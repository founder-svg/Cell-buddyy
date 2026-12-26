package com.cellbuddyy.emilock

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val prefs = SecurityPrefs(context)
        if (prefs.isNocReleased) return

        // Always start background sync service on boot so lock works even without opening app
        if (prefs.enrollmentCode.isNotEmpty() && prefs.supabaseKey.isNotEmpty()) {
            val svc = Intent(context, SupabaseSyncService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc)
            } else {
                context.startService(svc)
            }
        }

        if (prefs.isLocked) {
            val lockIntent = Intent(context, LockScreenActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            }
            context.startActivity(lockIntent)
        }
    }
}
