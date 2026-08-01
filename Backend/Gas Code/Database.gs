/**
 * Database.gs - CRUD Engine & Database Initializer for Google Spreadsheet DB
 */
var Database = {
  getSpreadsheet: function() {
    try {
      // 1. Coba ambil dari Script Properties dengan KUNCI 'SPREADSHEET_ID'
      var prop = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
      
      // 2. Jika di Script Properties kosong, gunakan fallback dari CONFIG.SPREADSHEET_ID
      if ((!prop || String(prop).trim() === '') && typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) {
        prop = CONFIG.SPREADSHEET_ID;
      }
      
      if (prop && String(prop).trim() !== '') {
        var cleanId = String(prop).trim().replace(/^["']|["']$/g, '');
        // Extract ID jika yang dimasukkan adalah URL lengkap Google Sheets
        var urlMatch = cleanId.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (urlMatch && urlMatch[1]) {
          cleanId = urlMatch[1];
        }
        try {
          return SpreadsheetApp.openById(cleanId);
        } catch(e1) {
          console.error('Error opening SPREADSHEET_ID (' + cleanId + '):', e1);
          Logger.log('Gagal membuka SPREADSHEET_ID dengan ID: "' + cleanId + '". Error: ' + e1.toString());
        }
      } else {
        Logger.log('Properti SPREADSHEET_ID tidak ditemukan di Script Properties maupun CONFIG.');
      }
      try {
        var active = SpreadsheetApp.getActiveSpreadsheet();
        if (active) return active;
      } catch(e2) {
        console.error('Error getting active spreadsheet:', e2);
      }
    } catch(err) {
      console.error('Error in Database.getSpreadsheet:', err);
    }
    return null;
  },
  
  resolveSheetName: function(ss, name) {
    if (!ss || !name) return name;
    if (ss.getSheetByName(name)) return name;
    
    var aliases = {
      'student': 'siswa',
      'students': 'siswa',
      'transactions': 'transaksi_pelanggaran',
      'transaction': 'transaksi_pelanggaran',
      'violations': 'master_pelanggaran',
      'violation': 'master_pelanggaran',
      'user': 'users',
      'password_reset_requests': 'password_reset_requests'
    };
    
    var target = aliases[String(name).toLowerCase()];
    if (target && ss.getSheetByName(target)) {
      return target;
    }
    return name;
  },

  getTableData: function(sheetName) {
    try {
      var ss = this.getSpreadsheet();
      if (!ss) return [];
      var actualName = this.resolveSheetName(ss, sheetName);
      var sheet = ss.getSheetByName(actualName);
      if (!sheet) return [];
      var data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) return [];
      var headers = data[0];
      var result = [];
      for (var i = 1; i < data.length; i++) {
        var row = {};
        for (var j = 0; j < headers.length; j++) {
          if (headers[j]) {
            row[headers[j]] = data[i][j];
          }
        }
        result.push(row);
      }
      return result;
    } catch(err) {
      console.error('Error in Database.getTableData(' + sheetName + '):', err);
      return [];
    }
  },
  
  insertRow: function(sheetName, record) {
    try {
      var ss = this.getSpreadsheet();
      if (!ss) return record;
      var actualName = this.resolveSheetName(ss, sheetName);
      var sheet = ss.getSheetByName(actualName);
      if (!sheet) {
        sheet = ss.insertSheet(actualName);
      }
      var lastCol = sheet.getLastColumn();
      if (lastCol === 0) {
        var initialHeaders = Object.keys(record);
        sheet.appendRow(initialHeaders);
        lastCol = initialHeaders.length;
      }
      var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
      var row = headers.map(function(h) { return record[h] !== undefined ? record[h] : ''; });
      sheet.appendRow(row);
      return record;
    } catch(err) {
      console.error('Error in Database.insertRow(' + sheetName + '):', err);
      return record;
    }
  },

  updateRow: function(sheetName, id, updatedRecord) {
    try {
      var ss = this.getSpreadsheet();
      if (!ss) return false;
      var actualName = this.resolveSheetName(ss, sheetName);
      var sheet = ss.getSheetByName(actualName);
      if (!sheet) return false;

      var data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) return false;

      var headers = data[0];
      var idColIdx = headers.indexOf('id');
      if (idColIdx === -1) idColIdx = headers.indexOf('id_siswa');
      if (idColIdx === -1) idColIdx = headers.indexOf('nis');
      if (idColIdx === -1) idColIdx = headers.indexOf('User ID');
      if (idColIdx === -1) idColIdx = 0;

      for (var i = 1; i < data.length; i++) {
        var rowVal = String(data[i][idColIdx] || '');
        if (rowVal === String(id) || rowVal.toLowerCase() === String(id).toLowerCase()) {
          var rowIdx = i + 1; // 1-based row index
          for (var j = 0; j < headers.length; j++) {
            var h = headers[j];
            if (updatedRecord[h] !== undefined) {
              sheet.getRange(rowIdx, j + 1).setValue(updatedRecord[h]);
            }
          }
          return true;
        }
      }
      return false;
    } catch(err) {
      console.error('Error in Database.updateRow(' + sheetName + '):', err);
      return false;
    }
  },

  deleteRow: function(sheetName, id) {
    try {
      var ss = this.getSpreadsheet();
      if (!ss) return false;
      var actualName = this.resolveSheetName(ss, sheetName);
      var sheet = ss.getSheetByName(actualName);
      if (!sheet) return false;

      var data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) return false;

      var headers = data[0];
      var idColIdx = headers.indexOf('id');
      if (idColIdx === -1) idColIdx = headers.indexOf('id_siswa');
      if (idColIdx === -1) idColIdx = headers.indexOf('nis');
      if (idColIdx === -1) idColIdx = headers.indexOf('User ID');
      if (idColIdx === -1) idColIdx = 0;

      for (var i = 1; i < data.length; i++) {
        var rowVal = String(data[i][idColIdx] || '');
        if (rowVal === String(id) || rowVal.toLowerCase() === String(id).toLowerCase()) {
          sheet.deleteRow(i + 1);
          return true;
        }
      }
      return false;
    } catch(err) {
      console.error('Error in Database.deleteRow(' + sheetName + '):', err);
      return false;
    }
  },
  
  logActivity: function(userName, role, action, details) {
    try {
      this.insertRow('activity_log', {
        id: 'log-' + Date.now(),
        timestamp: new Date().toISOString(),
        userName: userName || 'Admin',
        userRole: role || 'admin',
        action: action || 'ACTION',
        details: details || ''
      });
    } catch(e) { console.error(e); }
  },

  /**
   * Automatic Database Initializer
   * Creates required sheets, headers, and default data idempotently.
   */
  setupDatabase: function() {
    var logs = [];
    var report = {
      status: 'SUCCESS',
      createdSheets: [],
      existingSheets: [],
      errors: [],
      logs: logs
    };

    function logMsg(msg) {
      var timestamp = new Date().toLocaleTimeString();
      var formatted = '[' + timestamp + '] ' + msg;
      console.log(formatted);
      logs.push(formatted);
    }

    logMsg('=== Memulai Inisialisasi Database SMART POINT SISWA ===');

    try {
      var ss = this.getSpreadsheet();
      if (!ss) {
        var errStr = 'Spreadsheet tidak dapat diakses! Pastikan SPREADSHEET_ID atau active spreadsheet valid.';
        logMsg('ERROR: ' + errStr);
        report.status = 'ERROR';
        report.errors.push(errStr);
        return report;
      }

      logMsg('Spreadsheet terhubung: "' + ss.getName() + '" (ID: ' + ss.getId() + ')');

      // Table Definitions & Headers
      var SCHEMA = {
        'users': [
          'id', 'nama', 'username', 'password', 'role', 'status', 'created_at', 'updated_at'
        ],
        'siswa': [
          'id', 'nis', 'nama', 'jenis_kelamin', 'jurusan', 'tingkat', 'kelas', 'status', 'created_at', 'updated_at'
        ],
        'jurusan': [
          'id', 'kode', 'nama_jurusan', 'status'
        ],
        'kelas': [
          'id', 'nama_kelas', 'jurusan', 'tingkat', 'wali_kelas', 'status'
        ],
        'master_pelanggaran': [
          'id', 'kode', 'nama_pelanggaran', 'kategori', 'poin', 'status'
        ],
        'transaksi_pelanggaran': [
          'id', 'no_transaksi', 'tanggal', 'nis', 'nama_siswa', 'kelas', 'id_pelanggaran', 'nama_pelanggaran', 'kategori', 'poin', 'keterangan', 'petugas', 'created_at'
        ],
        'settings': [
          'key', 'value', 'description', 'updated_at'
        ],
        'activity_log': [
          'id', 'timestamp', 'userName', 'userRole', 'action', 'details'
        ],
        'backup_history': [
          'id', 'timestamp', 'fileName', 'fileId', 'fileUrl', 'status', 'created_by'
        ],
        'promotion_history': [
          'id', 'timestamp', 'tahun_ajaran', 'total_siswa', 'detail', 'created_by'
        ],
        'maintenance_history': [
          'id', 'timestamp', 'status', 'pesan', 'created_by'
        ],
        'password_reset_requests': [
          'id', 'tanggal', 'username', 'nama', 'email', 'nomor_whatsapp', 'alasan', 'status', 'diproses_oleh', 'tanggal_proses'
        ]
      };

      // Default Data Definitions
      var DEFAULT_DATA = {
        'settings': [
          ['Nama Sekolah', 'SMK NEGERI 1 DEMAK', 'Nama resmi instansi sekolah', new Date().toISOString()],
          ['Tahun Ajaran Aktif', '2025/2026', 'Tahun ajaran operasional aktif', new Date().toISOString()],
          ['Semester Aktif', 'Ganjil', 'Semester operasional aktif', new Date().toISOString()],
          ['Logo Sekolah', 'https://via.placeholder.com/150', 'URL logo resmi sekolah', new Date().toISOString()],
          ['Maintenance Mode', 'OFF', 'Status pemeliharaan sistem', new Date().toISOString()],
          ['Threshold Point Warning', '50', 'Batas poin peringatan siswa', new Date().toISOString()],
          ['Threshold Point Dikeluarkan', '100', 'Batas poin tindakan tegas', new Date().toISOString()]
        ],
        'users': [
          ['user-admin-1', 'Administrator Utama', 'admin', 'admin123', 'admin', 'Aktif', new Date().toISOString(), new Date().toISOString()]
        ]
      };

      var sheetKeys = Object.keys(SCHEMA);

      for (var i = 0; i < sheetKeys.length; i++) {
        var sheetName = sheetKeys[i];
        var headers = SCHEMA[sheetName];
        var sheet = ss.getSheetByName(sheetName);

        if (!sheet) {
          logMsg('Membuat sheet baru: "' + sheetName + '"...');
          sheet = ss.insertSheet(sheetName);
          report.createdSheets.push(sheetName);
        } else {
          logMsg('Sheet "' + sheetName + '" sudah ada. Memeriksa header...');
          report.existingSheets.push(sheetName);
        }

        // Set / Validate Header Row
        if (sheet.getLastRow() === 0) {
          logMsg('Menambahkan header otomatis untuk sheet: "' + sheetName + '"');
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f3f4f6');
        }

        // Seed Default Data if table has no data rows (only header row)
        if (sheet.getLastRow() === 1 && DEFAULT_DATA[sheetName]) {
          logMsg('Menambahkan data awal default untuk sheet: "' + sheetName + '"...');
          var rows = DEFAULT_DATA[sheetName];
          sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
          logMsg('Berhasil memasukkan ' + rows.length + ' baris data awal ke sheet "' + sheetName + '"');
        }
      }

      logMsg('=== Inisialisasi Database Selesai dengan Sukses ===');
      logMsg('Total sheet dibuat: ' + report.createdSheets.length);
      logMsg('Total sheet yang sudah ada: ' + report.existingSheets.length);

      this.logActivity('System', 'admin', 'SETUP_DATABASE', 'Inisialisasi database berhasil dijalankan.');

    } catch (err) {
      logMsg('CRITICAL ERROR saat inisialisasi database: ' + err.toString());
      report.status = 'ERROR';
      report.errors.push(err.toString());
    }

    return report;
  }
};

/**
 * Top-level global function for Google Apps Script Editor execution
 * Allows running `setupDatabase()` directly from the Google Apps Script dropdown menu.
 */
function setupDatabase() {
  return Database.setupDatabase();
}

