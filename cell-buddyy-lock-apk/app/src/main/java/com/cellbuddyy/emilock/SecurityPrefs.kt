package com.cellbuddyy.emilock

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class SecurityPrefs(context: Context) {
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs = EncryptedSharedPreferences.create(
        context,
        "cell_buddyy_lock_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    var isLocked: Boolean
        get() = prefs.getBoolean("is_locked", false)
        set(v) = prefs.edit().putBoolean("is_locked", v).apply()

    var isNocReleased: Boolean
        get() = prefs.getBoolean("noc_released", false)
        set(v) = prefs.edit().putBoolean("noc_released", v).apply()

    var lockKey: String
        get() = prefs.getString("lock_key", "") ?: ""
        set(v) = prefs.edit().putString("lock_key", v).apply()

    var masterPin: String
        get() = prefs.getString("master_pin", "492810") ?: "492810"
        set(v) = prefs.edit().putString("master_pin", v).apply()

    var storeName: String
        get() = prefs.getString("store_name", "Cell Buddyy Mobile Hub") ?: "Cell Buddyy Mobile Hub"
        set(v) = prefs.edit().putString("store_name", v).apply()

    var storePhone: String
        get() = prefs.getString("store_phone", "+91 98250 44110") ?: "+91 98250 44110"
        set(v) = prefs.edit().putString("store_phone", v).apply()

    var storeUpi: String
        get() = prefs.getString("store_upi", "cellbuddyy@hdfcbank") ?: "cellbuddyy@hdfcbank"
        set(v) = prefs.edit().putString("store_upi", v).apply()

    var dueAmount: String
        get() = prefs.getString("due_amount", "₹4,500") ?: "₹4,500"
        set(v) = prefs.edit().putString("due_amount", v).apply()

    var nextDueEpochMs: Long
        get() = prefs.getLong("next_due_epoch", 0L)
        set(v) = prefs.edit().putLong("next_due_epoch", v).apply()

    var enrollmentCode: String
        get() = prefs.getString("enrollment_code", "") ?: ""
        set(v) = prefs.edit().putString("enrollment_code", v).apply()

    var supabaseUrl: String
        get() = prefs.getString("supabase_url", "https://unmlktxrykqutsgnjqob.supabase.co")
            ?: "https://unmlktxrykqutsgnjqob.supabase.co"
        set(v) = prefs.edit().putString("supabase_url", v).apply()

    var supabaseKey: String
        get() = prefs.getString("supabase_key", "sb_publishable_HSMsgPaXzSUQahe5WtKzyQ_0xC934iG")
            ?: "sb_publishable_HSMsgPaXzSUQahe5WtKzyQ_0xC934iG"
        set(v) = prefs.edit().putString("supabase_key", v).apply()

    fun clearAll() {
        prefs.edit().clear().apply()
    }
}
