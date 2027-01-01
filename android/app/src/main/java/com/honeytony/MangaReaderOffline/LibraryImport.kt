package com.honeytony.MangaReaderOffline

import android.app.Activity
import android.content.Intent
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter
import com.facebook.react.uimanager.ViewManager
import org.json.JSONObject
import java.io.File
import java.util.zip.ZipInputStream
import java.util.zip.ZipEntry
import kotlin.concurrent.thread

class LibraryPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(LibraryImport(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class LibraryImport(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "LibraryImport"
  private val root = File(ctx.filesDir, "library-v1")
  @Volatile private var pending: Promise? = null
  @Volatile private var cancelled = false
  private var catalog = ""
  private var checks = ""

  init {
    ctx.addActivityEventListener(object : BaseActivityEventListener() {
      override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != 4572) return
        val promise = pending ?: return
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) {
          pending = null
          promise.resolve(false)
          return
        }
        thread {
          try {
            val source = ctx.contentResolver.openInputStream(uri) ?: error("Файл недоступен")
            val result = ZipInputStream(source.buffered(131072)).use { readLibrary(it) }
            promise.resolve(if (cancelled) false else result)
          } catch (e: Exception) {
            promise.reject("IMPORT", e.message ?: "Не удалось прочитать архив", e)
          } finally {
            pending = null
          }
        }
      }
    })
  }

  @ReactMethod fun cancel() { cancelled = true }

  @ReactMethod fun pick(json: String, crc: String, promise: Promise) {
    if (pending != null) return promise.reject("BUSY", "Импорт уже запущен")
    catalog = json
    checks = crc
    cancelled = false
    pending = promise
    try {
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = "*/*"
      }
      val activity = ctx.currentActivity ?: error("Откройте приложение")
      activity.startActivityForResult(intent,4572)
    } catch (e: Exception) {
      pending = null
      promise.reject("PICK",e)
    }
  }

  @ReactMethod fun inventory(promise: Promise) {
    thread {
      try {
        val sizes = Arguments.createMap()
        root.listFiles()?.forEach { dir ->
          dir.listFiles()?.forEach { file ->
            sizes.putDouble(dir.name + "/" + file.name, file.length().toDouble())
          }
        }
        promise.resolve(sizes)
      } catch (e: Exception) { promise.reject("STORAGE",e) }
    }
  }

  private fun readLibrary(zip: ZipInputStream): Any {
    val expected = JSONObject(checks)
    var legacy = false
    val buffer = ByteArray(65536)
    fun entry(name: String, size: Long = -1) {
      val e = zip.nextEntry ?: error("Неполный архив")
      require(e.method == ZipEntry.STORED && e.name == name && (!legacy || e.crc == expected.getLong(name)) &&
        (if (size < 0) e.size in 1L..8000000L else e.size == size)) {
          "Файл .webtoon повреждён или несовместим"
      }
      if (!legacy && name.startsWith("chapters/")) require(e.crc == name.takeLast(12).take(8).toLong(16))
    }
    entry("manifest.json")
    val text = zip.readBytes().toString(Charsets.UTF_8)
    val manifest = JSONObject(text)
    require(manifest.getString("format") == "webtoon")
    legacy = manifest.getInt("version") == 1
    val pages = if (legacy) {
      require(java.util.zip.CRC32().apply { update(text.toByteArray()) }.value == expected.getLong("manifest.json"))
      entry("chapters.json")
      zip.closeEntry()
      org.json.JSONArray(catalog)
    } else {
      require(manifest.getInt("version") == 2)
      val id = manifest.getString("id")
      require(id.matches(Regex("[a-z0-9_-]{1,120}")))
      val list = manifest.getJSONArray("pages")
      require(list.length() in 1..60000)
      var chapter = -1
      var ordinal = 0
      for (i in 0 until list.length()) {
        val p = list.getJSONObject(i)
        val c = p.getInt("chapter")
        require(c in 0..99999999 && c >= chapter)
        if (chapter != c) { chapter = c; ordinal = 0 }
        ordinal++
        val path = p.getString("path")
        val prefix = "$id/$chapter-$ordinal-"
        require(path.startsWith(prefix) && path.removePrefix(prefix).matches(Regex("[0-9a-f]{8}[.]jpg")))
        require(p.getLong("size") in 1L..16777216L && p.getInt("width") in 1..8192 && p.getInt("height") in 1..3000)
      }
      val cover = manifest.getString("cover")
      require(cover.length <= 500000 && cover.startsWith("/9j/"))
      ctx.getJSModule(RCTDeviceEventEmitter::class.java).emit("libraryCover", cover)
      list
    }
    var need = 0L
    for (i in 0 until pages.length()) {
      val p = pages.getJSONObject(i)
      val size = p.getLong("size")
      if (File(root,p.getString("path")).length() != size) need += size
    }
    require(ctx.filesDir.usableSpace >= need + 67108864L) {
      "Недостаточно места. Нужно ещё выделить " + (need / 1048576 + 65) + " МБ"
    }
    for (i in 0 until pages.length()) {
      if (cancelled) return false
      val page = pages.getJSONObject(i)
      // V2 paths have been validated before any file is opened.
      val path = page.getString("path")
      val file = File(root,path)
      val size = page.getLong("size")
      entry("chapters/" + path,size)
      if (file.length() == size) {
        zip.closeEntry()
      } else {
        file.parentFile!!.mkdirs()
        val tmp = File(file.path + ".part")
        try {
          tmp.outputStream().use { output ->
            while (true) {
              val n = zip.read(buffer)
              if (n < 0) break
              output.write(buffer,0,n)
            }
          }
          check(tmp.length() == size && tmp.renameTo(file)) { "Ошибка сохранения страницы" }
        } finally { tmp.delete() }
      }
      if (pages.length() < 100 || i % 32 == 0 || i+1 == pages.length()) {
        ctx.getJSModule(RCTDeviceEventEmitter::class.java)
          .emit("libraryProgress", (i+1)*100/pages.length())
      }
    }
    return if (legacy) true else text
  }
}
