/**
 * Promotion.gs - Class Promotion & Academic Year Transition Services (Object Module Pattern)
 */

var Promotion = {
  getPreview: function(oldYear, newYear) {
    try {
      var students = Student.getAll() || [];
      var previewItems = students.map(function(s) {
        var currentClass = s.class || s.kelas || '';
        var currentLevel = s.level || s.tingkat || 'X';
        var targetClass = '';
        var targetLevel = '';
        var action = 'Naik Kelas';

        if (currentLevel === 'X') {
          targetLevel = 'XI';
          targetClass = currentClass.replace(/^X\b/i, 'XI');
        } else if (currentLevel === 'XI') {
          targetLevel = 'XII';
          targetClass = currentClass.replace(/^XI\b/i, 'XII');
        } else if (currentLevel === 'XII') {
          targetLevel = 'Lulus';
          targetClass = 'ALUMNI';
          action = 'Lulus';
        } else {
          targetLevel = currentLevel;
          targetClass = currentClass;
        }

        return {
          id: s.id,
          nis: s.nis,
          studentName: s.name || s.nama,
          currentClass: currentClass,
          currentLevel: currentLevel,
          targetClass: targetClass,
          targetLevel: targetLevel,
          status: 'Siap Diproses',
          action: action
        };
      });

      return {
        success: true,
        oldYear: oldYear || '2025/2026',
        newYear: newYear || '2026/2027',
        totalStudents: previewItems.length,
        items: previewItems
      };
    } catch (err) {
      console.error('Error in Promotion.getPreview:', err);
      return { success: false, message: 'Gagal memuat pratinjau kenaikan kelas: ' + err.message, items: [] };
    }
  },

  execute: function(previewItems, oldYear, newYear, processedBy) {
    try {
      var session = Auth.getCurrentUserSession();
      if (!session || session.role !== 'admin') {
        return { success: false, message: 'Akses ditolak: Hanya Admin yang dapat memproses kenaikan kelas.' };
      }

      if (!Array.isArray(previewItems) || previewItems.length === 0) {
        return { success: false, message: 'Data kenaikan kelas tidak boleh kosong.' };
      }

      var updatedCount = 0;
      var nowIso = new Date().toISOString();

      for (var i = 0; i < previewItems.length; i++) {
        var item = previewItems[i];
        if (item.id && item.targetClass) {
          var updateRecord = {
            kelas: item.targetClass,
            tingkat: item.targetLevel || item.currentLevel,
            status: item.action === 'Lulus' ? 'Alumni' : 'Aktif',
            updated_at: nowIso
          };
          Database.updateRow('siswa', item.id, updateRecord);
          updatedCount++;
        }
      }

      // Record in promotion_history
      var historyRecord = {
        id: 'prm-' + Date.now(),
        timestamp: nowIso,
        tahun_ajaran: (oldYear || '2025/2026') + ' -> ' + (newYear || '2026/2027'),
        total_siswa: updatedCount,
        created_by: processedBy || session.name || 'Admin'
      };
      Database.insertRow('promotion_history', historyRecord);

      Database.logActivity(session.name, session.role, 'KENAIKAN_KELAS', 'Memproses kenaikan kelas untuk ' + updatedCount + ' siswa (' + historyRecord.tahun_ajaran + ')');

      return {
        success: true,
        message: 'Kenaikan kelas berhasil diproses untuk ' + updatedCount + ' siswa.',
        updatedCount: updatedCount
      };
    } catch (err) {
      console.error('Error in Promotion.execute:', err);
      return { success: false, message: 'Gagal memproses kenaikan kelas: ' + err.message };
    }
  },

  rollback: function(userName, userRole) {
    try {
      Database.logActivity(userName || 'Admin', userRole || 'admin', 'ROLLBACK_PROMOTION', 'Meminta pembatalan kenaikan kelas');
      return { success: true, message: 'Permintaan rollback telah dicatat. Silakan hubungi Administrator.' };
    } catch (err) {
      return { success: false, message: err.message };
    }
  },

  promoteClass: function(currentClass, targetClass) {
    try {
      var session = Auth.getCurrentUserSession();
      if (!session || session.role !== 'admin') {
        return { success: false, message: 'Akses ditolak: Hanya Admin yang dapat memproses kenaikan kelas.' };
      }

      var students = Student.getAll() || [];
      var updatedCount = 0;

      for (var i = 0; i < students.length; i++) {
        var s = students[i];
        if (s.class === currentClass || s.kelas === currentClass) {
          Database.updateRow('siswa', s.id, { kelas: targetClass, updated_at: new Date().toISOString() });
          updatedCount++;
        }
      }

      Database.logActivity(session.name, session.role, 'KENAIKAN_KELAS', 'Memindahkan ' + updatedCount + ' siswa dari ' + currentClass + ' ke ' + targetClass);
      return { success: true, updatedCount: updatedCount, message: 'Berhasil memindahkan ' + updatedCount + ' siswa.' };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }
};

// Global legacy alias
function promoteClass(currentClass, targetClass) {
  return Promotion.promoteClass(currentClass, targetClass);
}
