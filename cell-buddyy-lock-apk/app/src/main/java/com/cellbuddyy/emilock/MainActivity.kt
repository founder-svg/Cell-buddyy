package com.cellbuddyy.emilock

import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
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

        if (prefs.isLocked && !prefs.isNocReleased) {
            startActivity(Intent(this, LockScreenActivity::class.java))
            finish()
            return
        }

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#081833"))
            setPadding(48, 80, 48, 80)
            gravity = Gravity.CENTER
        }

        val title = TextView(this).apply {
            text = "Cell Buddyy Protect"
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
        }

        val status = TextView(this).apply {
            text = if (isOwner) {
                "Device Owner Active (Tamper-Proof Protection Enabled)\nStore: ${prefs.storeName}\nHelpline: ${prefs.storePhone}"
            } else {
                "Not Enrolled as Device Owner.\nRun via QR Provisioning or:\nadb shell dpm set-device-owner com.cellbuddyy.emilock/.DeviceAdminReceiver"
            }
            textSize = 14f
            setTextColor(Color.parseColor(if (isOwner) "#00C8B8" else "#FF6B4A"))
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 0)
        }

        layout.addView(title)
        layout.addView(status)
        setContentView(layout)
    }
}
