package com.cellbuddyy.emilock

import android.content.Context
import android.content.Intent
import androidx.work.Worker
import androidx.work.WorkerParameters

/**
 * Runs periodically offline via WorkManager.
 * If current time passes dueDate + 3 days grace period and EMI is unpaid, locks device offline.
 */
class OfflineEmiWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        val prefs = SecurityPrefs(applicationContext)
        if (prefs.isNocReleased) return Result.success()

        val dueMs = prefs.nextDueEpochMs
        val threeDaysMs = 3L * 24L * 60L * 60L * 1000L
        if (dueMs > 0L && System.currentTimeMillis() > dueMs + threeDaysMs) {
            prefs.isLocked = true
            val i = Intent(applicationContext, LockScreenActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            }
            applicationContext.startActivity(i)
        }
        return Result.success()
    }
}
