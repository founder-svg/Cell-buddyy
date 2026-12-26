package com.cellbuddyy.emilock

import android.app.ActivityManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.WindowManager
import android.widget.*
import androidx.appcompat.app.AppCompatActivity

/**
 * Full-screen Kiosk Lock Screen displaying BIG BOLD text in English, Hindi & Gujarati.
 * Blocks Back/Home/Recents when Device Owner LockTask mode is active.
 */
class LockScreenActivity : AppCompatActivity() {

    private lateinit var prefs: SecurityPrefs
    private val handler = Handler(Looper.getMainLooper())

    private val unlockReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            unlockAndClose()
        }
    }

    private val unlockCheckRunnable = object : Runnable {
        override fun run() {
            if (!prefs.isLocked) {
                unlockAndClose()
            } else {
                handler.postDelayed(this, 2000L)
            }
        }
    }

    private fun unlockAndClose() {
        try { stopLockTask() } catch (_: Exception) {}
        finish()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = SecurityPrefs(this)

        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
        )

        val root = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#081833"))
        }

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 64, 48, 64)
            gravity = Gravity.CENTER_HORIZONTAL
        }

        val badge = TextView(this).apply {
            text = "LOCKED · EMI OVERDUE"
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#E11D48"))
            setPadding(28, 12, 28, 12)
        }

        val storeTitle = TextView(this).apply {
            text = prefs.storeName.uppercase()
            textSize = 16f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#00C8B8"))
            setPadding(0, 24, 0, 8)
            gravity = Gravity.CENTER
        }

        val dueView = TextView(this).apply {
            text = "DUE: ${prefs.dueAmount}"
            textSize = 30f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#FF6B4A"))
            setPadding(0, 4, 0, 28)
            gravity = Gravity.CENTER
        }

        // Big 3-Language Professional Warning Messages
        val enMsg = makeBigMsg(
            "Pay your due EMI amount immediately. Only after payment will your phone be unlocked.",
            "#FFFFFF"
        )
        val hiMsg = makeBigMsg(
            "आपकी ईएमआई (EMI) राशि बकाया है। कृपया बकाया भुगतान करें, भुगतान के बाद ही आपका फोन अनलॉक होगा।",
            "#FDE047"
        )
        val guMsg = makeBigMsg(
            "તમારો EMI હપ્તો બાકી છે. કૃપા કરીને બાકી રકમ ચૂકવો, ચૂકવણી કર્યા પછી જ તમારો ફોન અનલોક થશે.",
            "#00C8B8"
        )

        val paymentInfo = TextView(this).apply {
            text = "UPI ID: ${prefs.storeUpi}\nHelpline: ${prefs.storePhone}"
            textSize = 15f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#E2E8F0"))
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 24)
        }

        val callBtn = Button(this).apply {
            text = "CALL STORE (${prefs.storePhone})"
            setBackgroundColor(Color.parseColor("#0066FF"))
            setTextColor(Color.WHITE)
            setOnClickListener {
                startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${prefs.storePhone}")))
            }
        }

        // Offline Unlock PIN Box
        val pinInput = EditText(this).apply {
            hint = "Enter 6-Digit Offline Unlock PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#94A3B8"))
            gravity = Gravity.CENTER
            setPadding(24, 24, 24, 24)
        }

        val unlockBtn = Button(this).apply {
            text = "UNLOCK WITH OFFLINE PIN"
            setBackgroundColor(Color.parseColor("#00C8B8"))
            setTextColor(Color.parseColor("#081833"))
            setOnClickListener {
                if (pinInput.text.toString().trim() == prefs.masterPin) {
                    prefs.isLocked = false
                    try { stopLockTask() } catch (_: Exception) {}
                    finish()
                } else {
                    Toast.makeText(this@LockScreenActivity, "Invalid PIN", Toast.LENGTH_SHORT).show()
                }
            }
        }

        container.addView(badge)
        container.addView(storeTitle)
        container.addView(dueView)
        container.addView(enMsg)
        container.addView(hiMsg)
        container.addView(guMsg)
        container.addView(paymentInfo)
        container.addView(callBtn)
        container.addView(pinInput)
        container.addView(unlockBtn)
        root.addView(container)
        setContentView(root)
    }

    private fun makeBigMsg(body: String, hexColor: String): TextView =
        TextView(this).apply {
            text = body
            textSize = 20f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor(hexColor))
            setPadding(0, 14, 0, 14)
        }

    override fun onResume() {
        super.onResume()
        val filter = IntentFilter(SupabaseSyncService.ACTION_UNLOCK_NOW)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(unlockReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(unlockReceiver, filter)
        }
        handler.post(unlockCheckRunnable)

        if (prefs.isLocked) {
            val am = getSystemService(ACTIVITY_SERVICE) as ActivityManager
            if (am.lockTaskModeState == ActivityManager.LOCK_TASK_MODE_NONE) {
                try { startLockTask() } catch (_: Exception) {}
            }
        } else {
            unlockAndClose()
        }
    }

    override fun onPause() {
        super.onPause()
        handler.removeCallbacks(unlockCheckRunnable)
        try { unregisterReceiver(unlockReceiver) } catch (_: Exception) {}
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Blocked while locked
    }
}
