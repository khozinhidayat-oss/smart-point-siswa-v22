/**
 * Violation.gs - Master Data & Input Pelanggaran Siswa Services (Object Module Pattern)
 */

var MasterViolation = {
  getAll: function() {
    try {
      var rows = Database.getTableData('master_pelanggaran') || [];
      return rows.map(function(r) {
        return {
          id: String(r.id || r.kode || ''),
          code: String(r.kode || r.code || r.id || ''),
          kode: String(r.kode || r.code || r.id || ''),
          name: String(r.nama_pelanggaran || r.name || r.nama || ''),
          namaPelanggaran: String(r.nama_pelanggaran || r.name || r.nama || ''),
          category: String(r.kategori || r.category || 'Kedisiplinan'),
          kategori: String(r.kategori || r.category || 'Kedisiplinan'),
          points: Number(r.poin || r.points || 0),
          poin: Number(r.poin || r.points || 0),
          action: String(r.tindakan || r.action || 'Teguran Lisan'),
          status: String(r.status || 'Aktif')
        };
      });
    } catch (err) {
      console.error('Error in MasterViolation.getAll:', err);
      return [];
    }
  },

  save: function(data) {
    try {
      if (!data) return { success: false, message: 'Data pelanggaran tidak valid.' };

      var session = Auth.getCurrentUserSession();
      var id = data.id || data.code ? String(data.id || data.code) : ('PLG-' + Date.now());
      var record = {
        id: id,
        kode: data.kode || data.code || id,
        nama_pelanggaran: data.namaPelanggaran || data.name || data.nama || '',
        kategori: data.kategori || data.category || 'Kedisiplinan',
        poin: Number(data.poin || data.points || 0),
        status: data.status || 'Aktif'
      };

      if (data.id) {
        Database.updateRow('master_pelanggaran', data.id, record);
        Database.logActivity(session.name || 'Admin', session.role || 'admin', 'EDIT_MASTER_PELANGGARAN', 'Mengubah pelanggaran: ' + record.nama_pelanggaran);
      } else {
        Database.insertRow('master_pelanggaran', record);
        Database.logActivity(session.name || 'Admin', session.role || 'admin', 'TAMBAH_MASTER_PELANGGARAN', 'Menambah pelanggaran: ' + record.nama_pelanggaran);
      }

      return { success: true, message: 'Master pelanggaran berhasil disimpan.', data: record };
    } catch (err) {
      console.error('Error in MasterViolation.save:', err);
      return { success: false, message: 'Gagal menyimpan master pelanggaran: ' + err.message };
    }
  },

  remove: function(id) {
    try {
      if (!id) return { success: false, message: 'ID pelanggaran wajib diisi.' };
      var session = Auth.getCurrentUserSession();
      Database.deleteRow('master_pelanggaran', id);
      Database.logActivity(session.name || 'Admin', session.role || 'admin', 'HAPUS_MASTER_PELANGGARAN', 'Menghapus master pelanggaran ID: ' + id);
      return { success: true, message: 'Master pelanggaran berhasil dihapus.' };
    } catch (err) {
      console.error('Error in MasterViolation.remove:', err);
      return { success: false, message: 'Gagal menghapus master pelanggaran: ' + err.message };
    }
  }
};

var Violation = {
  getAll: function() {
    try {
      var rows = Database.getTableData('transaksi_pelanggaran') || [];
      if (rows.length === 0) {
        rows = Database.getTableData('transactions') || [];
      }
      return rows.map(function(t) {
        return {
          id: String(t.id || t.no_transaksi || ''),
          noTransaksi: String(t.no_transaksi || t.id || ''),
          studentId: String(t.studentId || t.nis || t.id_siswa || ''),
          studentName: String(t.nama_siswa || t.studentName || t.nama || ''),
          nis: String(t.nis || t.studentId || ''),
          class: String(t.kelas || t.class || ''),
          violationId: String(t.id_pelanggaran || t.violationId || ''),
          violationName: String(t.nama_pelanggaran || t.violationName || ''),
          category: String(t.kategori || t.category || ''),
          points: Number(t.poin || t.points || 0),
          action: String(t.tindakan || t.action || ''),
          date: String(t.tanggal || t.date || new Date().toISOString().split('T')[0]),
          time: String(t.waktu || t.time || '07:00'),
          location: String(t.lokasi || t.location || 'Lingkungan Sekolah'),
          notes: String(t.keterangan || t.notes || ''),
          officerName: String(t.petugas || t.officerName || 'Admin'),
          createdAt: String(t.created_at || t.createdAt || '')
        };
      });
    } catch (err) {
      console.error('Error in Violation.getAll:', err);
      return [];
    }
  },

  record: function(payload) {
    try {
      if (!payload) return { success: false, message: 'Data transaksi pelanggaran tidak valid.' };

      var session = Auth.getCurrentUserSession();
      if (!session || !session.isLoggedIn) {
        return { success: false, message: 'Session login tidak aktif. Silakan login kembali.' };
      }

      var officerName = session.name || 'Admin';
      var officerRole = session.role || 'admin';

      if (officerRole !== 'admin' && officerRole !== 'kesiswaan') {
        return { success: false, message: 'Akses ditolak: Hanya Admin dan Kesiswaan yang dapat mencatat pelanggaran.' };
      }

      var trxId = 'trx-' + Date.now();
      var nowIso = new Date().toISOString();

      var record = {
        id: trxId,
        no_transaksi: trxId,
        tanggal: payload.date || payload.tanggal || nowIso.split('T')[0],
        nis: payload.nis || payload.studentId || '',
        nama_siswa: payload.studentName || payload.nama_siswa || '',
        kelas: payload.class || payload.kelas || '',
        id_pelanggaran: payload.violationId || payload.id_pelanggaran || '',
        nama_pelanggaran: payload.violationName || payload.nama_pelanggaran || '',
        kategori: payload.category || payload.kategori || 'Kedisiplinan',
        poin: Number(payload.points || payload.poin || 0),
        keterangan: payload.notes || payload.keterangan || '',
        petugas: officerName,
        created_at: nowIso
      };

      Database.insertRow('transaksi_pelanggaran', record);
      Database.logActivity(officerName, officerRole, 'INPUT_PELANGGARAN', 'Siswa: ' + record.nama_siswa + ' (' + record.poin + ' Poin)');

      return { success: true, message: 'Transaksi pelanggaran berhasil dicatat.', transactionId: trxId, data: record };
    } catch (err) {
      console.error('Error in Violation.record:', err);
      return { success: false, message: 'Gagal mencatat transaksi pelanggaran: ' + err.message };
    }
  },

  remove: function(id) {
    try {
      if (!id) return { success: false, message: 'ID transaksi pelanggaran wajib diisi.' };
      var session = Auth.getCurrentUserSession();
      Database.deleteRow('transaksi_pelanggaran', id);
      Database.deleteRow('transactions', id);
      Database.logActivity(session.name || 'Admin', session.role || 'admin', 'HAPUS_PELANGGARAN', 'Menghapus transaksi pelanggaran ID: ' + id);
      return { success: true, message: 'Transaksi pelanggaran berhasil dihapus.' };
    } catch (err) {
      console.error('Error in Violation.remove:', err);
      return { success: false, message: 'Gagal menghapus transaksi pelanggaran: ' + err.message };
    }
  }
};

// Global legacy RPC aliases
function getMasterViolations() {
  return MasterViolation.getAll();
}

function saveTransaction(payload) {
  return Violation.record(payload);
}
