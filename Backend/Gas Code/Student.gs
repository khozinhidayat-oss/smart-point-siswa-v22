/**
 * Student.gs - Student Management Module (Object Module Pattern)
 */

var Student = {
  getAll: function() {
    try {
      var rows = Database.getTableData('siswa') || [];
      if (rows.length === 0) {
        rows = Database.getTableData('student') || [];
      }
      return rows.map(function(r) {
        return {
          id: String(r.id || r.id_siswa || r.nis || ''),
          nis: String(r.nis || r.NIS || ''),
          name: String(r.nama || r.Name || r.name || r.nama_siswa || ''),
          nama: String(r.nama || r.Name || r.name || r.nama_siswa || ''),
          gender: String(r.jenis_kelamin || r.gender || r.Jenis_Kelamin || 'L'),
          jenisKelamin: String(r.jenis_kelamin || r.gender || r.Jenis_Kelamin || 'L'),
          major: String(r.jurusan || r.Major || r.nama_jurusan || ''),
          jurusan: String(r.jurusan || r.Major || r.nama_jurusan || ''),
          level: String(r.tingkat || r.Level || r.Tingkat || 'X'),
          tingkat: String(r.tingkat || r.Level || r.Tingkat || 'X'),
          class: String(r.kelas || r.Class || r.nama_kelas || ''),
          kelas: String(r.kelas || r.Class || r.nama_kelas || ''),
          status: String(r.status || r.Status || 'Aktif'),
          points: Number(r.points || r.poin || 0),
          createdAt: String(r.created_at || r.createdAt || ''),
          updatedAt: String(r.updated_at || r.updatedAt || '')
        };
      });
    } catch (err) {
      console.error('Error in Student.getAll:', err);
      return [];
    }
  },

  getById: function(id) {
    if (!id) return null;
    var all = this.getAll();
    var cleanId = String(id).trim().toLowerCase();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id.toLowerCase() === cleanId || all[i].nis.toLowerCase() === cleanId) {
        return all[i];
      }
    }
    return null;
  },

  save: function(studentData) {
    try {
      if (!studentData) {
        return { success: false, message: 'Data siswa belum lengkap.' };
      }

      var nis = String(studentData.nis || studentData.NIS || '').trim();
      var nama = String(studentData.nama || studentData.name || studentData.Name || '').trim();
      var jurusan = String(studentData.jurusan || studentData.major || studentData.Major || '').trim();
      var tingkat = String(studentData.tingkat || studentData.level || studentData.Level || '').trim();
      var kelas = String(studentData.kelas || studentData.class || studentData.Class || '').trim();
      var status = String(studentData.status || studentData.Status || 'Aktif').trim();
      var gender = String(studentData.jenisKelamin || studentData.gender || studentData.jenis_kelamin || 'L').trim();

      // Strict validation per user requirements
      if (!nis || !nama || !jurusan || !tingkat || !kelas || !status) {
        return {
          success: false,
          message: 'Data siswa belum lengkap. Mohon isi NIS, Nama, Jurusan, Tingkat, Kelas, dan Status.'
        };
      }

      var nowIso = new Date().toISOString();
      var studentId = studentData.id ? String(studentData.id).trim() : '';

      var record = {
        id: studentId || ('std-' + Date.now()),
        nis: nis,
        nama: nama,
        jenis_kelamin: gender,
        jurusan: jurusan,
        tingkat: tingkat,
        kelas: kelas,
        status: status,
        updated_at: nowIso
      };

      var session = Auth.getCurrentUserSession();
      var sessionUser = session && session.name ? session.name : 'System';
      var sessionRole = session && session.role ? session.role : 'admin';

      if (studentId) {
        var updated = Database.updateRow('siswa', studentId, record);
        if (!updated) {
          // If not updated by ID, try updating by NIS or insert new
          updated = Database.updateRow('siswa', nis, record);
        }
        if (!updated) {
          record.created_at = nowIso;
          Database.insertRow('siswa', record);
        }
        Database.logActivity(sessionUser, sessionRole, 'EDIT_SISWA', 'Mengubah data siswa: ' + nama + ' (NIS: ' + nis + ')');
        return { success: true, message: 'Data siswa berhasil diperbarui.', data: record };
      } else {
        record.created_at = nowIso;
        Database.insertRow('siswa', record);
        Database.logActivity(sessionUser, sessionRole, 'TAMBAH_SISWA', 'Menambah siswa baru: ' + nama + ' (NIS: ' + nis + ')');
        return { success: true, message: 'Data siswa berhasil disimpan.', data: record };
      }
    } catch (err) {
      console.error('Error in Student.save:', err);
      return { success: false, message: 'Gagal menyimpan data siswa: ' + err.message };
    }
  },

  remove: function(id) {
    try {
      if (!id) {
        return { success: false, message: 'ID siswa wajib diisi.' };
      }

      var session = Auth.getCurrentUserSession();
      var sessionUser = session && session.name ? session.name : 'System';
      var sessionRole = session && session.role ? session.role : 'admin';

      var deleted = Database.deleteRow('siswa', id);
      if (!deleted) {
        deleted = Database.deleteRow('student', id);
      }

      Database.logActivity(sessionUser, sessionRole, 'HAPUS_SISWA', 'Menghapus data siswa ID/NIS: ' + id);
      return { success: true, message: 'Data siswa berhasil dihapus.' };
    } catch (err) {
      console.error('Error in Student.remove:', err);
      return { success: false, message: 'Gagal menghapus data siswa: ' + err.message };
    }
  },

  importBatch: function(studentsList) {
    try {
      if (!Array.isArray(studentsList) || studentsList.length === 0) {
        return { success: false, message: 'Data import siswa kosong.' };
      }

      var successCount = 0;
      var failCount = 0;

      for (var i = 0; i < studentsList.length; i++) {
        var res = this.save(studentsList[i]);
        if (res && res.success) {
          successCount++;
        } else {
          failCount++;
        }
      }

      var session = Auth.getCurrentUserSession();
      Database.logActivity(session ? session.name : 'System', session ? session.role : 'admin', 'IMPORT_SISWA', 'Import batch ' + successCount + ' siswa berhasil, ' + failCount + ' gagal');

      return {
        success: true,
        message: 'Import data siswa selesai. Sukses: ' + successCount + ', Gagal: ' + failCount,
        data: { successCount: successCount, failCount: failCount }
      };
    } catch (err) {
      console.error('Error in Student.importBatch:', err);
      return { success: false, message: 'Gagal import batch siswa: ' + err.message };
    }
  }
};

// Global legacy fallback function definitions
function getAllStudents() {
  return Student.getAll();
}

function saveStudentRecord(data) {
  return Student.save(data);
}

function deleteStudent(id) {
  return Student.remove(id);
}
