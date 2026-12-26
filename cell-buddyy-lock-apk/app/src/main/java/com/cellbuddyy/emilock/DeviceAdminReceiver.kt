package com.cellbuddyy.emilock

import android.app.admin.DeviceAdminReceiver as AndroidDeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.UserManager

class DeviceAdminReceiver : AndroidDeviceAdminReceiver() {

    override fun onProfileProvisioningComplete(context: Context, intent: Intent) {
        super.onProfileProvisioningComplete(context, intent)
        applyTamperProofPolicies(context)
    }

    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        applyTamperProofPolicies(context)
    }

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        SupabaseSyncService.reportTamperAlert(context, "ADMIN_DISABLE_ATTEMPTED")
        return "Cell Buddyy EMI Protection is active. Disabling will alert the store."
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        SupabaseSyncService.reportTamperAlert(context, "ADMIN_DISABLED_OR_UNINSTALLED")
    }

    companion object {
        fun getComponentName(context: Context): ComponentName =
            ComponentName(context, DeviceAdminReceiver::class.java)

        fun applyTamperProofPolicies(context: Context) {
            val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            val admin = getComponentName(context)
            if (!dpm.isDeviceOwnerApp(context.packageName)) return

            // 1. Block App Uninstall
            dpm.setUninstallBlocked(admin, context.packageName, true)

            // 2. Block Factory Reset, Safe Mode, ADB/USB Debugging, Guest Users & SD Mount
            dpm.addUserRestriction(admin, UserManager.DISALLOW_FACTORY_RESET)
            dpm.addUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
            dpm.addUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES)
            dpm.addUserRestriction(admin, UserManager.DISALLOW_ADD_USER)
            dpm.addUserRestriction(admin, UserManager.DISALLOW_MOUNT_PHYSICAL_MEDIA)

            // 3. Whitelist this package for Kiosk Lock Task Mode
            dpm.setLockTaskPackages(admin, arrayOf(context.packageName))
        }

        fun releaseDeviceOnNoc(context: Context) {
            val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            val admin = getComponentName(context)
            if (!dpm.isDeviceOwnerApp(context.packageName)) return

            dpm.clearUserRestriction(admin, UserManager.DISALLOW_FACTORY_RESET)
            dpm.clearUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
            dpm.clearUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES)
            dpm.clearUserRestriction(admin, UserManager.DISALLOW_ADD_USER)
            dpm.clearUserRestriction(admin, UserManager.DISALLOW_MOUNT_PHYSICAL_MEDIA)
            dpm.setUninstallBlocked(admin, context.packageName, false)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                dpm.clearDeviceOwnerApp(context.packageName)
            }
        }
    }
}
