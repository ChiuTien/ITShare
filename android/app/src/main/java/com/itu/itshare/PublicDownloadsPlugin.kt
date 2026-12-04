package com.itu.itshare

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "PublicDownloads")
class PublicDownloadsPlugin : Plugin() {
    @PluginMethod
    fun download(call: PluginCall) {
        val url = call.getString("url")
        val fileName = call.getString("fileName")

        if (url.isNullOrBlank() || fileName.isNullOrBlank()) {
            call.reject("L’URL et le nom du fichier sont obligatoires.")
            return
        }

        try {
            val request = DownloadManager.Request(Uri.parse(url))
                .setTitle(fileName)
                .setDescription("Téléchargement ITShare")
                .setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
                )
                .setDestinationInExternalPublicDir(
                    Environment.DIRECTORY_DOWNLOADS,
                    fileName
                )

            val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            val downloadId = manager.enqueue(request)
            call.resolve(JSObject().put("downloadId", downloadId))
        } catch (error: Exception) {
            call.reject("Impossible de démarrer le téléchargement dans Download.", error)
        }
    }

    @PluginMethod
    fun getProgress(call: PluginCall) {
        val downloadId = call.getLong("downloadId")
        if (downloadId == null) {
            call.reject("L’identifiant du téléchargement est obligatoire.")
            return
        }

        val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val cursor = manager.query(DownloadManager.Query().setFilterById(downloadId))

        cursor.use {
            if (!it.moveToFirst()) {
                call.reject("Le téléchargement est introuvable.")
                return
            }

            val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
            val bytes = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
            val total = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
            val result = JSObject()
                .put("bytesDownloaded", bytes)
                .put("totalBytes", total)

            when (status) {
                DownloadManager.STATUS_SUCCESSFUL -> {
                    result.put("state", "complete")
                    result.put("progress", 100)
                    result.put(
                        "uri",
                        it.getString(it.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI))
                    )
                }
                DownloadManager.STATUS_FAILED -> {
                    result.put("state", "failed")
                    result.put(
                        "reason",
                        it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
                    )
                }
                else -> {
                    result.put("state", "pending")
                    if (total > 0) {
                        result.put("progress", (bytes * 100 / total).toInt())
                    }
                }
            }

            call.resolve(result)
        }
    }
}
