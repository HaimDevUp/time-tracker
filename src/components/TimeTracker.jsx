import React, { useState, useEffect, useRef } from 'react';
import { saveToExcel, formatTime, parseTimeToSeconds, getTodayDate } from '../utils/excelUtils';
import './TimeTracker.css';

const TimeTracker = () => {
  const [projectName, setProjectName] = useState('');
  const [timeEntries, setTimeEntries] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStartTime, setCurrentStartTime] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeEntryId, setActiveEntryId] = useState(null);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);

  // טעינת נתונים מ-localStorage בעת טעינת הקומפוננטה
  useEffect(() => {
    const savedEntries = localStorage.getItem(`timeEntries_${getTodayDate()}`);
    if (savedEntries) {
      try {
        const parsed = JSON.parse(savedEntries);
        setTimeEntries(parsed);
      } catch (error) {
        console.error('שגיאה בטעינת נתונים:', error);
      }
    }
  }, []);

  // שמירת נתונים ל-localStorage בכל שינוי
  useEffect(() => {
    localStorage.setItem(`timeEntries_${getTodayDate()}`, JSON.stringify(timeEntries));
  }, [timeEntries]);

  // ניהול הטיימר
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - startTimeRef.current) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  // התחלת טיימר חדש
  const handleStart = () => {
    if (!projectName.trim()) {
      alert('אנא הזן שם חברה/פרויקט');
      return;
    }

    const now = new Date();
    const timeString = now.toLocaleTimeString('he-IL', { hour12: false });

    setCurrentStartTime(timeString);
    startTimeRef.current = Date.now();
    setElapsedSeconds(0);
    setIsRunning(true);
    setActiveEntryId(null);
  };

  // עצירת טיימר
  const handleStop = () => {
    if (!isRunning) return;

    const now = new Date();
    const endTimeString = now.toLocaleTimeString('he-IL', { hour12: false });
    const duration = formatTime(elapsedSeconds);

    if (activeEntryId !== null) {
      // עדכון שורה קיימת
      setTimeEntries(prevEntries =>
        prevEntries.map(entry => {
          if (entry.id === activeEntryId) {
            const currentTotalSeconds = parseTimeToSeconds(entry.totalTime);
            const newTotalSeconds = currentTotalSeconds + elapsedSeconds;
            const newTotalTime = formatTime(newTotalSeconds);

            return {
              ...entry,
              endTime: endTimeString,
              duration: formatTime(elapsedSeconds),
              totalTime: newTotalTime,
              isActive: false
            };
          }
          return entry;
        })
      );
    } else {
      // יצירת שורה חדשה
      const newEntry = {
        id: Date.now(),
        projectName: projectName,
        startTime: currentStartTime,
        endTime: endTimeString,
        duration: duration,
        totalTime: duration,
        isActive: false
      };

      setTimeEntries(prevEntries => [...prevEntries, newEntry]);
    }

    setIsRunning(false);
    setElapsedSeconds(0);
    setActiveEntryId(null);
    setCurrentStartTime(null);
  };

  // המשך עבודה על שורה קיימת
  const handleResume = (entryId) => {
    if (isRunning) {
      handleStop();
    }

    const entry = timeEntries.find(e => e.id === entryId);
    if (!entry) return;

    const now = new Date();
    const timeString = now.toLocaleTimeString('he-IL', { hour12: false });

    setProjectName(entry.projectName);
    setCurrentStartTime(timeString);
    startTimeRef.current = Date.now();
    setElapsedSeconds(0);
    setIsRunning(true);
    setActiveEntryId(entryId);

    // עדכון סטטוס השורה
    setTimeEntries(prevEntries =>
      prevEntries.map(e =>
        e.id === entryId ? { ...e, isActive: true } : { ...e, isActive: false }
      )
    );
  };

  // שמירה ל-Excel
  const handleSave = () => {
    if (timeEntries.length === 0) {
      alert('אין נתונים לשמירה');
      return;
    }

    const success = saveToExcel(timeEntries);
    if (success) {
      alert('הנתונים נשמרו בהצלחה!');
    } else {
      alert('אירעה שגיאה בשמירה');
    }
  };

  return (
    <div className="time-tracker">
      <div className="tracker-controls">
        <div className="input-group">
          <label htmlFor="project-name">חברה/פרויקט:</label>
          <input
            id="project-name"
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="הזן שם חברה או פרויקט"
            disabled={isRunning}
          />
        </div>

        <div className="button-group">
          {!isRunning ? (
            <button onClick={handleStart} className="btn btn-start" disabled={!projectName.trim()}>
              התחל (Run)
            </button>
          ) : (
            <button onClick={handleStop} className="btn btn-stop">
              עצור (Stop)
            </button>
          )}
        </div>

        {isRunning && (
          <div className="timer-display">
            <span className="timer-label">זמן נוכחי:</span>
            <span className="timer-value">{formatTime(elapsedSeconds)}</span>
          </div>
        )}
      </div>

      <div className="table-container">
        <table className="time-table">
          <thead>
            <tr>
              <th>חברה/פרויקט</th>
              <th>שעת התחלה</th>
              <th>שעת סיום</th>
              <th>משך זמן</th>
              <th>זמן כולל מצטבר</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {timeEntries.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-message">
                  אין רשומות עדיין. התחל למעקב שעות עבודה.
                </td>
              </tr>
            ) : (
              timeEntries.map((entry) => (
                <tr key={entry.id} className={entry.isActive ? 'active-row' : ''}>
                  <td>{entry.projectName}</td>
                  <td>{entry.startTime}</td>
                  <td>{entry.endTime || '-'}</td>
                  <td>{entry.duration}</td>
                  <td className="total-time">{entry.totalTime}</td>
                  <td>
                    <button
                      onClick={() => handleResume(entry.id)}
                      className="btn btn-resume"
                      disabled={isRunning && activeEntryId !== entry.id}
                    >
                      המשך (Resume)
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="save-section">
        <button onClick={handleSave} className="btn btn-save" disabled={timeEntries.length === 0}>
          שמור ל-Excel
        </button>
        <p className="save-info">
          הנתונים נשמרים אוטומטית ב-localStorage. לחץ על "שמור ל-Excel" כדי להוריד את הקובץ.
        </p>
      </div>
    </div>
  );
};

export default TimeTracker;
