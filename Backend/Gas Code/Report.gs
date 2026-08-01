/**
 * Report.gs - Reports & Discipline Status Backend Services (Object Module Pattern)
 */

var Report = {
  getPointSummaries: function() {
    try {
      var students = Student.getAll() || [];
      var transactions = Violation.getAll() || [];

      var summaryMap = {};
      students.forEach(function(s) {
        summaryMap[s.id] = {
          studentId: s.id,
          studentName: s.name || s.nama,
          nis: s.nis,
          class: s.class || s.kelas,
          major: s.major || s.jurusan,
          gender: s.gender || s.jenisKelamin,
          totalPoints: 0,
          totalViolations: 0,
          disciplineStatus: 'Aman',
          statusNotes: '',
          lastViolationDate: '-'
        };
      });

      transactions.forEach(function(t) {
        var sId = t.studentId || t.nis;
        if (!sId) return;

        // Try match by studentId or NIS
        var matchedKey = null;
        if (summaryMap[sId]) {
          matchedKey = sId;
        } else {
          for (var k in summaryMap) {
            if (summaryMap[k].nis === sId || summaryMap[k].studentId === sId) {
              matchedKey = k;
              break;
            }
          }
        }

        if (matchedKey && summaryMap[matchedKey]) {
          summaryMap[matchedKey].totalPoints += Number(t.points || 0);
          summaryMap[matchedKey].totalViolations += 1;
          if (t.date && (summaryMap[matchedKey].lastViolationDate === '-' || t.date > summaryMap[matchedKey].lastViolationDate)) {
            summaryMap[matchedKey].lastViolationDate = t.date;
          }
        }
      });

      var resultList = [];
      for (var key in summaryMap) {
        var item = summaryMap[key];
        // Calculate status category based on points
        if (item.totalPoints >= 100) {
          item.disciplineStatus = 'SP 3';
        } else if (item.totalPoints >= 75) {
          item.disciplineStatus = 'SP 2';
        } else if (item.totalPoints >= 50) {
          item.disciplineStatus = 'SP 1';
        } else if (item.totalPoints >= 25) {
          item.disciplineStatus = 'Peringatan Lisan';
        } else {
          item.disciplineStatus = 'Aman';
        }
        resultList.push(item);
      }

      return resultList;
    } catch (err) {
      console.error('Error in Report.getPointSummaries:', err);
      return [];
    }
  },

  generatePointReport: function(startDate, endDate, classFilter) {
    try {
      var transactions = Violation.getAll() || [];
      var result = transactions.filter(function(t) {
        if (startDate && t.date < startDate) return false;
        if (endDate && t.date > endDate) return false;
        if (classFilter && classFilter !== 'all' && t.class !== classFilter) return false;
        return true;
      });
      return { success: true, data: result, totalCount: result.length };
    } catch (err) {
      console.error('Error in Report.generatePointReport:', err);
      return { success: false, message: err.message, data: [] };
    }
  },

  exportReportExcel: function(reportData) {
    try {
      var session = Auth.getCurrentUserSession();
      var count = reportData ? reportData.length : 0;
      Database.logActivity(session ? session.name : 'System', session ? session.role : 'kesiswaan', 'EXPORT_LAPORAN', 'Mengunduh laporan sejumlah ' + count + ' baris');
      return { success: true, count: count };
    } catch (err) {
      return { success: false, message: err.message };
    }
  },

  updateDisciplineStatus: function(studentId, newStatus, userName, userRole) {
    try {
      if (!studentId || !newStatus) {
        return { success: false, message: 'ID siswa dan status baru wajib diisi.' };
      }

      var record = {
        id: studentId,
        discipline_status: newStatus,
        updated_at: new Date().toISOString()
      };

      Database.updateRow('siswa', studentId, record);
      Database.logActivity(userName || 'Admin', userRole || 'admin', 'UPDATE_DISCIPLINE_STATUS', 'Siswa ID: ' + studentId + ' diubah status kedisiplinan menjadi: ' + newStatus);

      return { success: true, message: 'Status kedisiplinan berhasil diperbarui.' };
    } catch (err) {
      console.error('Error in Report.updateDisciplineStatus:', err);
      return { success: false, message: 'Gagal memperbarui status kedisiplinan: ' + err.message };
    }
  }
};

// Global legacy aliases
function generatePointReport(startDate, endDate, classFilter) {
  return Report.generatePointReport(startDate, endDate, classFilter);
}

function exportReportExcel(reportData) {
  return Report.exportReportExcel(reportData);
}
