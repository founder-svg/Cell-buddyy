package com.cellbuddyy.emilock

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class CellBuddyMessagingService : FirebaseMessagingService() {

    override fun onMessageReceived(message: RemoteMessage) {
        val data = message.data
        val action = data["action"] ?: return
        val prefs = SecurityPrefs(this)

        data["dueAmount"]?.let { prefs.dueAmount = it }
        data["masterPin"]?.let { prefs.masterPin = it }
        data["storePhone"]?.let { prefs.storePhone = it }
        data["storeUpi"]?.let { prefs.storeUpi = it }

        when (action) {
            "LOCK_DEVICE" -> {
                prefs.isLocked = true
                val i = Intent(this, LockScreenActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                }
                startActivity(i)
            }
            "UNLOCK_DEVICE" -> {
                prefs.isLocked = false
            }
            "PRE_DUE_REMINDER", "POST_DUE_REMINDER" -> {
                val title = if (action == "POST_DUE_REMINDER") "EMI Overdue Warning" else "Upcoming EMI Reminder"
                val body = data["lockMessage"] ?: "Please pay your EMI of ${prefs.dueAmount} to avoid phone lock."
                showReminderNotification(title, body)
            }
            "RELEASE_NOC" -> {
                prefs.isLocked = false
                prefs.isNocReleased = true
                DeviceAdminReceiver.releaseDeviceOnNoc(this)
            }
        }
    }

    private fun showReminderNotification(title: String, body: String) {
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channelId = "cell_buddyy_emi_alerts"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            mgr.createNotificationChannel(
                NotificationChannel(channelId, "EMI Reminders", NotificationManager.IMPORTANCE_HIGH)
            )
        }
        val notif = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        mgr.notify(System.currentTimeMillis().toInt(), notif)
    }
}
