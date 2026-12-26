package com.cellbuddyy.emilock

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Polls Supabase every 8 seconds so Lock / Unlock commands from Cell Buddyy CRM
 * take effect live on test devices even without Firebase FCM configured.
 */
class SupabaseSyncService : Service() {

    private val executor = Executors.newSingleThreadExecutor()
    private val handler = Handler(Looper.getMainLooper())
    private var running = false

    private val pollRunnable = object : Runnable {
        override fun run() {
            if (!running) return
            executor.execute { pollOnce(applicationContext) }
            handler.postDelayed(this, 5000L)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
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
            .setContentText("Device synced with Cell Buddyy CRM")
            .build()
    }

    companion object {
        const val ACTION_UNLOCK_NOW = "com.cellbuddyy.emilock.ACTION_UNLOCK_NOW"

        private fun notifyUnlockNow(context: Context) {
            context.sendBroadcast(Intent(ACTION_UNLOCK_NOW).setPackage(context.packageName))
        }

        fun pollOnce(context: Context) {
            val prefs = SecurityPrefs(context)
            val code = prefs.enrollmentCode.trim()
            val urlStr = prefs.supabaseUrl.trim().trimEnd('/')
            val key = prefs.supabaseKey.trim()
            if (code.isEmpty() || urlStr.isEmpty() || key.isEmpty()) return

            try {
                // Accept either Enrollment Code (CB-KEY-XXXX) or Phone Lock Key (CB-XXXX-XXXX-XX)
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

                        if (status == "RELEASED_NOC") {
                            prefs.isLocked = false
                            prefs.isNocReleased = true
                            DeviceAdminReceiver.releaseDeviceOnNoc(context)
                            notifyUnlockNow(context)
                        } else if (status == "LOCKED") {
                            val wasLocked = prefs.isLocked
                            prefs.isLocked = true
                            if (!wasLocked) {
                                val i = Intent(context, LockScreenActivity::class.java).apply {
                                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                                }
                                context.startActivity(i)
                            }
                        } else {
                            if (prefs.isLocked) {
                                prefs.isLocked = false
                                notifyUnlockNow(context)
                            }
                        }
                    } else {
                        // Row deleted from CRM -> wipe local phone data, release lock & unlock immediately
                        prefs.isLocked = false
                        prefs.clearAll()
                        DeviceAdminReceiver.releaseDeviceOnNoc(context)
                        notifyUnlockNow(context)
                    }
                }
                conn.disconnect()
            } catch (_: Exception) {
                // Ignore transient offline errors
            }
        }
    }
}
