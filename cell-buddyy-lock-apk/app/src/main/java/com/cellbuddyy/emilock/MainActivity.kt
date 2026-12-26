package com.cellbuddyy.emilock

import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.Gravity
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = SecurityPrefs(this)
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val isOwner = dpm.isDeviceOwnerApp(packageName)

        if (isOwner) {
            DeviceAdminReceiver.applyTamperProofPolicies(this)
        }

        val workReq = PeriodicWorkRequestBuilder<OfflineEmiWorker>(6, TimeUnit.HOURS).build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "cell_buddyy_offline_emi_check",
            ExistingPeriodicWorkPolicy.KEEP,
            workReq
        )

        if (prefs.enrollmentCode.isNotEmpty() && prefs.supabaseKey.isNotEmpty()) {
            startSyncService()
        }

        if (prefs.isLocked && !prefs.isNocReleased) {
            startActivity(Intent(this, LockScreenActivity::class.java))
            finish()
            return
        }

        val root = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#081833"))
        }

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 64, 48, 64)
            gravity = Gravity.CENTER_HORIZONTAL
        }

        val title = TextView(this).apply {
            text = "Cell Buddyy Protect"
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
        }

        val status = TextView(this).apply {
            text = if (isOwner) {
                "Device Owner Active (Tamper-Proof Protection)"
            } else {
                "Standard Test Mode (For full hack-proof lock, enroll via QR or ADB Device Owner)"
            }
            textSize = 13f
            setTextColor(Color.parseColor(if (isOwner) "#00C8B8" else "#FDE047"))
            gravity = Gravity.CENTER
            setPadding(0, 12, 0, 28)
        }

        val codeInput = EditText(this).apply {
            hint = "Enrollment Code (CB-KEY-XXXX) or Lock Key"
            setText(prefs.enrollmentCode)
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#94A3B8"))
        }

        val keyInput = EditText(this).apply {
            hint = "Supabase Publishable Key (sb_publishable_...)"
            setText(prefs.supabaseKey)
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#94A3B8"))
        }

        val saveBtn = Button(this).apply {
            text = "ACTIVATE LIVE SYNC WITH CRM"
            setBackgroundColor(Color.parseColor("#00C8B8"))
            setTextColor(Color.parseColor("#081833"))
            setOnClickListener {
                val c = codeInput.text.toString().trim().uppercase()
                val k = keyInput.text.toString().trim()
                if (c.isEmpty() || k.isEmpty()) {
                    Toast.makeText(this@MainActivity, "Enter Enrollment Code & Key", Toast.LENGTH_SHORT).show()
                    return@setOnClickListener
                }
                prefs.enrollmentCode = c
                prefs.supabaseKey = k
                prefs.isNocReleased = false
                requestBackgroundPermissions()
                startSyncService()
                Toast.makeText(this@MainActivity, "Background Protection Active!", Toast.LENGTH_LONG).show()
            }
        }

        layout.addView(title)
        layout.addView(status)
        layout.addView(codeInput)
        layout.addView(keyInput)
        layout.addView(saveBtn)
        root.addView(layout)
        setContentView(root)
    }

    private fun requestBackgroundPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            if (!pm.isIgnoringBatteryOptimizations(packageName)) {
                try {
                    startActivity(
                        Intent(
                            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                            Uri.parse("package:$packageName")
                        )
                    )
                } catch (_: Exception) {}
            }
            if (!Settings.canDrawOverlays(this)) {
                try {
                    startActivity(
                        Intent(
                            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:$packageName")
                        )
                    )
                } catch (_: Exception) {}
            }
        }
    }

    private fun startSyncService() {
        val svc = Intent(this, SupabaseSyncService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(svc)
        } else {
            startService(svc)
        }
    }
}
