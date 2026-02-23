import * as XLSX from 'xlsx';

/**
 * מקבל את התאריך הנוכחי בפורמט YYYY-MM-DD
 */
export const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * ממיר שניות לפורמט HH:MM:SS
 */
export const formatTime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

/**
 * ממיר פורמט HH:MM:SS לשניות
 */
export const parseTimeToSeconds = (timeString) => {
  const parts = timeString.split(':');
  if (parts.length !== 3) return 0;
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const seconds = parseInt(parts[2], 10) || 0;
  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * שומר את הנתונים לקובץ Excel
 */
export const saveToExcel = (timeEntries) => {
  const todayDate = getTodayDate();
  const fileName = 'time-tracker.xlsx';

  let workbook;
  let worksheet;

  try {
    // ניסיון לטעון קובץ קיים
    const existingFile = localStorage.getItem('excelFile');
    if (existingFile) {
      const arrayBuffer = Uint8Array.from(atob(existingFile), c => c.charCodeAt(0)).buffer;
      workbook = XLSX.read(arrayBuffer, { type: 'array' });
    } else {
      // יצירת workbook חדש
      workbook = XLSX.utils.book_new();
    }

    // הכנת הנתונים ל-Excel
    const excelData = [
      ['חברה/פרויקט', 'שעת התחלה', 'שעת סיום', 'משך זמן', 'זמן כולל מצטבר']
    ];

    timeEntries.forEach(entry => {
      excelData.push([
        entry.projectName,
        entry.startTime,
        entry.endTime || '',
        entry.duration,
        entry.totalTime
      ]);
    });

    // יצירת worksheet
    worksheet = XLSX.utils.aoa_to_sheet(excelData);

    // עדכון או יצירת Sheet לפי תאריך
    if (workbook.SheetNames.includes(todayDate)) {
      workbook.Sheets[todayDate] = worksheet;
    } else {
      XLSX.utils.book_append_sheet(workbook, worksheet, todayDate);
    }

    // המרה ל-binary string ושמירה
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const base64String = btoa(String.fromCharCode(...new Uint8Array(excelBuffer)));
    
    // שמירה ב-localStorage (כגיבוי)
    localStorage.setItem('excelFile', base64String);
    localStorage.setItem('lastSaveDate', todayDate);

    // הורדת הקובץ
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('שגיאה בשמירה ל-Excel:', error);
    return false;
  }
};
