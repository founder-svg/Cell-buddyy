package com.cellbuddyy.emilock

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.work.WorkManager
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.util.concurrent.Executors

/**
 * Lightweight background service that polls Supabase every 5 seconds,
 * launches LockScreenActivity via Full-Screen Intent even when the app is closed,
 * sends device heartbeat/tamper alerts, and stops forever on RELEASED_NOC.
 */
class SupabaseSyncService : Service() {

    private val executor = Executors.newSingleThreadExecutor()
    private val handler = Handler(Looper.getMainLooper())
    private var running = false
    private var tickCount = 0

    private val pollRunnable = object : Runnable {
        override fun run() {
            if (!running) return
            val prefs = SecurityPrefs(applicationContext)
            if (prefs.isNocReleased) {
                stopSelf()
                return
            }
            tickCount++
            executor.execute {
                val stoppedForever = pollOnce(applicationContext, sendHeartbeat = (tickCount % 6 == 1))
                if (stoppedForever) {
                    handler.post { stopSelf() }
                }
            }
            handler.postDelayed(this, 5000L)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val prefs = SecurityPrefs(this)
        if (prefs.isNocReleased) {
            stopSelf()
            return START_NOT_STICKY
        }
        startForeground(101, buildForegroundNotification())
        if (!running) {
            running = true
            handler.post(pollRunnable)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        handler.removeCallbacks(pollRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun buildForegroundNotification(): Notification {
        val channelId = "cell_buddyy_sync"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            mgr.createNotificationChannel(
                NotificationChannel(channelId, "Cell Buddyy Protection", NotificationManager.IMPORTANCE_LOW)
            )
        }
        return NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_lock_lock)
            .setContentTitle("Cell Buddyy Protect Active")
            .setContentText("EMI device protection running in background")
            .setOngoing(true)
            .build()
    }

    companion object {
        const val ACTION_UNLOCK_NOW = "com.cellbuddyy.emilock.ACTION_UNLOCK_NOW"

        private fun notifyUnlockNow(context: Context) {
            context.sendBroadcast(Intent(ACTION_UNLOCK_NOW).setPackage(context.packageName))
        }

        private fun launchLockScreenFromBackground(context: Context) {
            val i = Intent(context, LockScreenActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            // 1. Direct startActivity (works immediately for Device Owner or when Overlay is granted)
            try {
                context.startActivity(i)
            } catch (_: Exception) {}

            // 2. Full-Screen Intent Notification (wakes & opens LockScreenActivity even when app is closed)
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val chId = "cell_buddyy_lock_urgent"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val ch = NotificationChannel(chId, "EMI Lock Alert", NotificationManager.IMPORTANCE_HIGH)
                ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                mgr.createNotificationChannel(ch)
            }
            val pi = PendingIntent.getActivity(
                context,
                999,
                i,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val notif = NotificationCompat.Builder(context, chId)
                .setSmallIcon(android.R.drawable.ic_lock_lock)
                .setContentTitle("Phone Locked — EMI Overdue")
                .setContentText("Tap to view payment details and unlock your phone.")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setFullScreenIntent(pi, true)
                .setAutoCancel(true)
                .build()
            mgr.notify(999, notif)
        }

        fun reportTamperAlert(context: Context, alertText: String) {
            val prefs = SecurityPrefs(context)
            val code = prefs.enrollmentCode.trim()
            val urlStr = prefs.supabaseUrl.trim().trimEnd('/')
            val key = prefs.supabaseKey.trim()
            if (code.isEmpty() || urlStr.isEmpty() || key.isEmpty()) return

            Executors.newSingleThreadExecutor().execute {
                try {
                    val url = URL("$urlStr/rest/v1/phone_locks?or=(enrollment_code.eq.$code,lock_key.eq.$code)")
                    val conn = (url.openConnection() as HttpURLConnection).apply {
                        requestMethod = "PATCH"
                        setRequestProperty("apikey", key)
                        setRequestProperty("Authorization", "Bearer $key")
                        setRequestProperty("Content-Type", "application/json")
                        doOutput = true
                    }
                    val payload = JSONObject().put("tamper_alert", alertText).toString()
                    conn.outputStream.use { it.write(payload.toByteArray()) }
                    conn.responseCode
                    conn.disconnect()
                } catch (_: Exception) {}
            }
        }

        /** Returns true if RELEASED_NOC or deleted (meaning backend should stop forever). */
        fun pollOnce(context: Context, sendHeartbeat: Boolean = false): Boolean {
            val prefs = SecurityPrefs(context)
            val code = prefs.enrollmentCode.trim()
            val urlStr = prefs.supabaseUrl.trim().trimEnd('/')
            val key = prefs.supabaseKey.trim()
            if (code.isEmpty() || urlStr.isEmpty() || key.isEmpty()) return false

            try {
                val url = URL("$urlStr/rest/v1/phone_locks?or=(enrollment_code.eq.$code,lock_key.eq.$code)&select=*")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    setRequestProperty("apikey", key)
                    setRequestProperty("Authorization", "Bearer $key")
                    connectTimeout = 5000
                    readTimeout = 5000
                }
                if (conn.responseCode == 200) {
                    val body = conn.inputStream.bufferedReader().readText()
                    val arr = JSONArray(body)
                    if (arr.length() > 0) {
                        val row = arr.getJSONObject(0)
                        val status = row.optString("lock_status", "ACTIVE_UNLOCKED")
                        prefs.masterPin = row.optString("master_pin", prefs.masterPin)
                        prefs.storeName = row.optString("store_name", prefs.storeName)
                        prefs.storePhone = row.optString("store_phone", prefs.storePhone)
                        prefs.storeUpi = row.optString("store_upi", prefs.storeUpi)
                        val dueNum = row.optDouble("due_amount", 0.0)
                        if (dueNum > 0) prefs.dueAmount = "₹${dueNum.toInt()}"

                        if (sendHeartbeat && status != "RELEASED_NOC") {
                            pushHeartbeat(context, urlStr, key, code)
                        }

                        if (status == "RELEASED_NOC") {
                            prefs.isLocked = false
                            prefs.isNocReleased = true
                            WorkManager.getInstance(context).cancelAllWork()
                            DeviceAdminReceiver.releaseDeviceOnNoc(context)
                            notifyUnlockNow(context)
                            return true
                        } else if (status == "LOCKED") {
                            val wasLocked = prefs.isLocked
                            prefs.isLocked = true
                            if (!wasLocked) {
                                launchLockScreenFromBackground(context)
                            }
                        } else {
                            if (prefs.isLocked) {
                                prefs.isLocked = false
                                notifyUnlockNow(context)
                            }
                        }
                    } else {
                        // Row deleted from CRM -> wipe data, unlock & stop forever
                        prefs.isLocked = false
                        prefs.clearAll()
                        WorkManager.getInstance(context).cancelAllWork()
                        DeviceAdminReceiver.releaseDeviceOnNoc(context)
                        notifyUnlockNow(context)
                        return true
                    }
                }
                conn.disconnect()
            } catch (_: Exception) {
                // Ignore transient offline errors
            }
            return false
        }

        private fun pushHeartbeat(context: Context, urlStr: String, key: String, code: String) {
            try {
                val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
                val isOwner = dpm.isDeviceOwnerApp(context.packageName)
                val url = URL("$urlStr/rest/v1/phone_locks?or=(enrollment_code.eq.$code,lock_key.eq.$code)")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "PATCH"
                    setRequestProperty("apikey", key)
                    setRequestProperty("Authorization", "Bearer $key")
                    setRequestProperty("Content-Type", "application/json")
                    doOutput = true
                }
                val payload = JSONObject()
                    .put("last_heartbeat", Instant.now().toString())
                    .put("is_device_owner", isOwner)
                    .toString()
                conn.outputStream.use { it.write(payload.toByteArray()) }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {}
        }
    }
}
