import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Check, Calendar, Target, TrendingUp, Award, Sun, Moon, Download, Filter, ChevronDown, LogOut } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';

// ==================== UTILITY FUNCTIONS ====================

const getDateKey = (date) => {
  return date.toISOString().split('T')[0];
};

const getDaysInRange = (startDate, endDate) => {
  const days = [];
  let currentDate = new Date(startDate);
  const end = new Date(endDate);
  
  while (currentDate <= end) {
    days.push(getDateKey(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return days;
};

const calculateStreak = (completions, goalStartDate) => {
  if (completions.length === 0) return { current: 0, longest: 0 };
  
  const sortedDates = completions.map(d => new Date(d)).sort((a, b) => b - a);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let expectedDate = new Date(today);
  
  // Calculate current streak
  for (const date of sortedDates) {
    const completionDate = new Date(date);
    completionDate.setHours(0, 0, 0, 0);
    
    if (completionDate.getTime() === expectedDate.getTime()) {
      currentStreak++;
      expectedDate.setDate(expectedDate.getDate() - 1);
    } else if (completionDate < expectedDate) {
      break;
    }
  }
  
  // Calculate longest streak
  const allDates = completions.map(d => new Date(d)).sort((a, b) => a - b);
  let prevDate = null;
  
  for (const date of allDates) {
    const currentDate = new Date(date);
    currentDate.setHours(0, 0, 0, 0);
    
    if (!prevDate) {
      tempStreak = 1;
    } else {
      const dayDiff = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));
      if (dayDiff === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    prevDate = currentDate;
  }
  longestStreak = Math.max(longestStreak, tempStreak);
  
  return { current: currentStreak, longest: longestStreak };
};

const getCompletionPercentage = (completions, startDate) => {
  const start = new Date(startDate);
  const today = new Date();
  const totalDays = Math.max(1, Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1);
  return Math.round((completions.length / totalDays) * 100);
};

const getMotivationalMessage = (streak) => {
  if (streak >= 30) return "🏆 Legendary! 30+ days streak!";
  if (streak >= 21) return "💎 Diamond streak! You're unstoppable!";
  if (streak >= 14) return "⭐ Two weeks strong! Amazing!";
  if (streak >= 7) return "🔥 7-day streak! Keep going!";
  if (streak >= 3) return "💪 Building momentum!";
  if (streak >= 1) return "✨ Great start!";
  return "🌱 Start your journey today!";
};

// ==================== HEATMAP COMPONENT ====================

const Heatmap = ({ completions, startDate }) => {
  const weeks = useMemo(() => {
    const today = new Date();
    const start = new Date(startDate);
    const weeksToShow = 12;
    const endDate = new Date(today);
    const startDateCalc = new Date(endDate);
    startDateCalc.setDate(startDateCalc.getDate() - (weeksToShow * 7));
    
    const completionSet = new Set(completions);
    const weekData = [];
    
    for (let w = 0; w < weeksToShow; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(startDateCalc);
        date.setDate(date.getDate() + (w * 7) + d);
        const dateKey = getDateKey(date);
        const isCompleted = completionSet.has(dateKey);
        const isFuture = date > today;
        const isBeforeStart = date < start;
        
        week.push({
          date: dateKey,
          completed: isCompleted,
          isFuture,
          isBeforeStart
        });
      }
      weekData.push(week);
    }
    
    return weekData;
  }, [completions, startDate]);
  
  return (
    <div className="heatmap-container">
      <div className="heatmap-label">Last 12 weeks</div>
      <div className="heatmap-grid">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="heatmap-week">
            {week.map((day, dayIdx) => (
              <div
                key={dayIdx}
                className={`heatmap-day ${day.completed ? 'completed' : ''} ${day.isFuture ? 'future' : ''} ${day.isBeforeStart ? 'before-start' : ''}`}
                title={day.date}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heatmap-legend">
        <span>Less</span>
        <div className="legend-box empty" />
        <div className="legend-box completed" />
        <span>More</span>
      </div>
    </div>
  );
};

// ==================== PROGRESS CHART COMPONENT ====================

const ProgressChart = ({ completions, startDate, type = 'weekly' }) => {
  const chartData = useMemo(() => {
    const data = [];
    const today = new Date();
    const periods = type === 'weekly' ? 7 : 30;
    
    for (let i = periods - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = getDateKey(date);
      const isCompleted = completions.includes(dateKey);
      
      data.push({
        label: type === 'weekly' ? date.toLocaleDateString('en-US', { weekday: 'short' }) : date.getDate(),
        completed: isCompleted,
        date: dateKey
      });
    }
    
    return data;
  }, [completions, startDate, type]);
  
  const maxHeight = 100;
  
  return (
    <div className="progress-chart">
      <div className="chart-title">{type === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'}</div>
      <div className="chart-bars">
        {chartData.map((item, idx) => (
          <div key={idx} className="chart-bar-wrapper">
            <div 
              className={`chart-bar ${item.completed ? 'completed' : 'empty'}`}
              style={{ height: item.completed ? `${maxHeight}%` : '20%' }}
            />
            <div className="chart-label">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== CIRCULAR PROGRESS COMPONENT ====================

const CircularProgress = ({ percentage, size = 120 }) => {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  
  return (
    <div className="circular-progress" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          className="progress-ring-bg"
          cx={size / 2}
          cy={size / 2}
          r={radius}
        />
        <circle
          className="progress-ring"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="progress-text">
        <span className="progress-value">{percentage}%</span>
      </div>
    </div>
  );
};

// ==================== GOAL CARD COMPONENT ====================

const GoalCard = ({ goal, onToggleComplete, onDelete, darkMode }) => {
  const today = getDateKey(new Date());
  const isCompletedToday = goal.completions.includes(today);
  const streaks = calculateStreak(goal.completions, goal.startDate);
  const completionPercentage = getCompletionPercentage(goal.completions, goal.startDate);
  
  const daysUntilDeadline = goal.deadline 
    ? Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;
  
  const priorityColors = {
    high: '#ef4444',
    medium: '#f59e0b',
    low: '#10b981'
  };
  
  return (
    <div className={`goal-card priority-${goal.priority}`}>
      <div className="goal-header">
        <div className="goal-title-section">
          <button
            className={`complete-btn ${isCompletedToday ? 'completed' : ''}`}
            onClick={() => onToggleComplete(goal.id, today)}
          >
            {isCompletedToday && <Check size={18} />}
          </button>
          <div>
            <h3 className="goal-title">{goal.name}</h3>
            <div className="goal-meta">
              <span className="priority-badge" style={{ backgroundColor: priorityColors[goal.priority] }}>
                {goal.priority}
              </span>
              {daysUntilDeadline !== null && (
                <span className={`deadline-badge ${daysUntilDeadline < 7 ? 'urgent' : ''}`}>
                  {daysUntilDeadline > 0 ? `${daysUntilDeadline}d left` : 'Overdue'}
                </span>
              )}
            </div>
          </div>
        </div>
        <button className="delete-btn" onClick={() => onDelete(goal.id)}>
          <Trash2 size={18} />
        </button>
      </div>
      
      <div className="goal-stats">
        <div className="stat">
          <div className="stat-icon">🔥</div>
          <div>
            <div className="stat-value">{streaks.current}</div>
            <div className="stat-label">Current Streak</div>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon">⭐</div>
          <div>
            <div className="stat-value">{streaks.longest}</div>
            <div className="stat-label">Best Streak</div>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon">📊</div>
          <div>
            <div className="stat-value">{completionPercentage}%</div>
            <div className="stat-label">Completion</div>
          </div>
        </div>
      </div>
      
      <Heatmap completions={goal.completions} startDate={goal.startDate} />
    </div>
  );
};

// ==================== MAIN APP COMPONENT ====================

const GoalTracker = () => {
  const { data: session } = useSession();
  const [goals, setGoals] = useState([]);
  const [darkMode, setDarkMode] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('streak');
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, goalId: null, goalName: '' });
  const [loading, setLoading] = useState(true);
  
  const [newGoal, setNewGoal] = useState({
    name: '',
    priority: 'medium',
    deadline: ''
  });
  
  // Load goals from API
  useEffect(() => {
    const fetchGoals = async () => {
      try {
        const response = await fetch('/api/goals');
        if (response.ok) {
          const data = await response.json();
          setGoals(data.goals);
        }
      } catch (error) {
        console.error('Failed to fetch goals:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGoals();
    
    const savedTheme = localStorage.getItem('darkMode');
    if (savedTheme !== null) {
      setDarkMode(savedTheme === 'true');
    }
  }, []);
  
  // Save theme preference
  useEffect(() => {
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);
  
  const addGoal = async () => {
    if (!newGoal.name.trim()) return;
    
    try {
      const response = await fetch('/api/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newGoal.name,
          priority: newGoal.priority,
          deadline: newGoal.deadline || null,
          startDate: getDateKey(new Date()),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setGoals([...goals, data.goal]);
        setNewGoal({ name: '', priority: 'medium', deadline: '' });
        setShowAddGoal(false);
      }
    } catch (error) {
      console.error('Failed to add goal:', error);
    }
  };
  
  const deleteGoal = (id) => {
    const goal = goals.find(g => g.id === id);
    if (goal) {
      setDeleteConfirm({ show: true, goalId: id, goalName: goal.name });
    }
  };
  
  const confirmDelete = async () => {
    try {
      const response = await fetch(`/api/goals?id=${deleteConfirm.goalId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setGoals(goals.filter(g => g.id !== deleteConfirm.goalId));
      }
    } catch (error) {
      console.error('Failed to delete goal:', error);
    } finally {
      setDeleteConfirm({ show: false, goalId: null, goalName: '' });
    }
  };
  
  const cancelDelete = () => {
    setDeleteConfirm({ show: false, goalId: null, goalName: '' });
  };
  
  const toggleComplete = async (goalId, date) => {
    try {
      const response = await fetch('/api/goals/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ goalId, date }),
      });

      if (response.ok) {
        setGoals(goals.map(goal => {
          if (goal.id === goalId) {
            const completions = goal.completions.includes(date)
              ? goal.completions.filter(d => d !== date)
              : [...goal.completions, date];
            return { ...goal, completions };
          }
          return goal;
        }));
      }
    } catch (error) {
      console.error('Failed to toggle completion:', error);
    }
  };
  
  const filteredGoals = useMemo(() => {
    let filtered = [...goals];
    const today = getDateKey(new Date());
    
    if (filterBy === 'completed') {
      filtered = filtered.filter(g => g.completions.includes(today));
    } else if (filterBy === 'incomplete') {
      filtered = filtered.filter(g => !g.completions.includes(today));
    }
    
    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'streak') {
        const streakA = calculateStreak(a.completions, a.startDate).current;
        const streakB = calculateStreak(b.completions, b.startDate).current;
        return streakB - streakA;
      } else if (sortBy === 'deadline') {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      } else if (sortBy === 'priority') {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return 0;
    });
    
    return filtered;
  }, [goals, filterBy, sortBy]);
  
  const dashboardStats = useMemo(() => {
    const today = getDateKey(new Date());
    const totalGoals = goals.length;
    const completedToday = goals.filter(g => g.completions.includes(today)).length;
    const activeGoals = goals.filter(g => {
      const streaks = calculateStreak(g.completions, g.startDate);
      return streaks.current > 0;
    }).length;
    
    const allStreaks = goals.map(g => calculateStreak(g.completions, g.startDate).current);
    const maxStreak = allStreaks.length > 0 ? Math.max(...allStreaks) : 0;
    
    return {
      totalGoals,
      completedToday,
      activeGoals,
      maxStreak
    };
  }, [goals]);
  
  const exportData = () => {
    const csvContent = [
      ['Goal Name', 'Priority', 'Start Date', 'Deadline', 'Current Streak', 'Longest Streak', 'Completion %', 'Total Completions'],
      ...goals.map(goal => {
        const streaks = calculateStreak(goal.completions, goal.startDate);
        const percentage = getCompletionPercentage(goal.completions, goal.startDate);
        return [
          goal.name,
          goal.priority,
          goal.startDate,
          goal.deadline || 'N/A',
          streaks.current,
          streaks.longest,
          percentage,
          goal.completions.length
        ];
      })
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `goal-tracker-${getDateKey(new Date())}.csv`;
    a.click();
  };
  
  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading your goals...</p>
        </div>
      ) : (
      <div className="container">
        {/* Header */}
        <header className="header">
          <div className="header-content">
            <div className="brand">
              <Target size={32} />
              <h1>GoalFlow</h1>
            </div>
            <div className="header-actions">
              <button className="icon-btn" onClick={exportData} title="Export Data">
                <Download size={20} />
              </button>
              <button className="icon-btn" onClick={() => setDarkMode(!darkMode)} title="Toggle Theme">
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button className="icon-btn" onClick={() => signOut({ callbackUrl: '/auth/signin' })} title="Sign Out">
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </header>
        
        {/* Navigation */}
        <nav className="nav">
          <button 
            className={`nav-btn ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveView('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-btn ${activeView === 'goals' ? 'active' : ''}`}
            onClick={() => setActiveView('goals')}
          >
            Goals
          </button>
          <button 
            className={`nav-btn ${activeView === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveView('analytics')}
          >
            Analytics
          </button>
          <button 
            className={`nav-btn ${activeView === 'history' ? 'active' : ''}`}
            onClick={() => setActiveView('history')}
          >
            History
          </button>
        </nav>
        
        {/* Dashboard View */}
        {activeView === 'dashboard' && (
          <div className="dashboard">
            <div className="motivational-banner">
              <h2>{getMotivationalMessage(dashboardStats.maxStreak)}</h2>
            </div>
            
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-icon" style={{ backgroundColor: '#6366f1' }}>
                  <Target size={24} />
                </div>
                <div className="stat-card-content">
                  <div className="stat-card-value">{dashboardStats.totalGoals}</div>
                  <div className="stat-card-label">Total Goals</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-card-icon" style={{ backgroundColor: '#10b981' }}>
                  <Check size={24} />
                </div>
                <div className="stat-card-content">
                  <div className="stat-card-value">{dashboardStats.completedToday}</div>
                  <div className="stat-card-label">Completed Today</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-card-icon" style={{ backgroundColor: '#f59e0b' }}>
                  <TrendingUp size={24} />
                </div>
                <div className="stat-card-content">
                  <div className="stat-card-value">{dashboardStats.activeGoals}</div>
                  <div className="stat-card-label">Active Streaks</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-card-icon" style={{ backgroundColor: '#ef4444' }}>
                  <Award size={24} />
                </div>
                <div className="stat-card-content">
                  <div className="stat-card-value">{dashboardStats.maxStreak}</div>
                  <div className="stat-card-label">Best Streak</div>
                </div>
              </div>
            </div>
            
            {goals.length > 0 && (
              <>
                <div className="charts-section">
                  <h2 className="section-title">Progress Overview</h2>
                  <div className="charts-grid">
                    {goals.slice(0, 3).map(goal => {
                      const percentage = getCompletionPercentage(goal.completions, goal.startDate);
                      return (
                        <div key={goal.id} className="chart-card">
                          <h3>{goal.name}</h3>
                          <CircularProgress percentage={percentage} />
                          <ProgressChart 
                            completions={goal.completions} 
                            startDate={goal.startDate}
                            type="weekly"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            
            {goals.length === 0 && (
              <div className="empty-state">
                <Target size={64} />
                <h3>No goals yet</h3>
                <p>Create your first goal to start tracking your progress!</p>
                <button className="btn btn-primary" onClick={() => {
                  setActiveView('goals');
                  setShowAddGoal(true);
                }}>
                  <Plus size={20} />
                  Create Goal
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Goals View */}
        {activeView === 'goals' && (
          <div className="goals-view">
            <div className="goals-header">
              <h2 className="section-title">My Goals</h2>
              <button className="btn btn-primary" onClick={() => setShowAddGoal(true)}>
                <Plus size={20} />
                Add Goal
              </button>
            </div>
            
            <div className="filters">
              <div className="filter-group">
                <label>Filter:</label>
                <select value={filterBy} onChange={(e) => setFilterBy(e.target.value)}>
                  <option value="all">All Goals</option>
                  <option value="completed">Completed Today</option>
                  <option value="incomplete">Incomplete Today</option>
                </select>
              </div>
              
              <div className="filter-group">
                <label>Sort by:</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="streak">Current Streak</option>
                  <option value="deadline">Deadline</option>
                  <option value="priority">Priority</option>
                </select>
              </div>
            </div>
            
            <div className="goals-grid">
              {filteredGoals.map(goal => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onToggleComplete={toggleComplete}
                  onDelete={deleteGoal}
                  darkMode={darkMode}
                />
              ))}
            </div>
            
            {filteredGoals.length === 0 && (
              <div className="empty-state">
                <Filter size={64} />
                <h3>No goals match your filters</h3>
                <p>Try adjusting your filter settings</p>
              </div>
            )}
          </div>
        )}
        
        {/* Analytics View */}
        {activeView === 'analytics' && (
          <div className="analytics-view">
            <h2 className="section-title">📊 Task Analytics</h2>
            
            {goals.length > 0 ? (
              <>
                {/* Daily Completion Rate */}
                <div className="analytics-section">
                  <h3 className="analytics-subtitle">Daily Completion Rate (Last 30 Days)</h3>
                  <div className="daily-completion-chart">
                    {(() => {
                      const last30Days = [];
                      const today = new Date();
                      
                      for (let i = 29; i >= 0; i--) {
                        const date = new Date(today);
                        date.setDate(date.getDate() - i);
                        const dateKey = getDateKey(date);
                        
                        const totalGoalsOnDate = goals.filter(g => 
                          new Date(g.startDate) <= date
                        ).length;
                        
                        const completedGoalsOnDate = goals.filter(g => 
                          g.completions.includes(dateKey)
                        ).length;
                        
                        const completionRate = totalGoalsOnDate > 0 
                          ? Math.round((completedGoalsOnDate / totalGoalsOnDate) * 100)
                          : 0;
                        
                        last30Days.push({
                          date: dateKey,
                          day: date.getDate(),
                          month: date.toLocaleDateString('en-US', { month: 'short' }),
                          totalGoals: totalGoalsOnDate,
                          completed: completedGoalsOnDate,
                          rate: completionRate
                        });
                      }
                      
                      const maxRate = Math.max(...last30Days.map(d => d.rate), 100);
                      
                      return (
                        <>
                          <div className="completion-rate-chart">
                            {last30Days.map((day, idx) => (
                              <div key={idx} className="rate-bar-wrapper">
                                <div 
                                  className="rate-bar"
                                  style={{ 
                                    height: `${(day.rate / maxRate) * 100}%`,
                                    background: day.rate >= 80 ? 'linear-gradient(180deg, #10b981 0%, #059669 100%)' :
                                               day.rate >= 50 ? 'linear-gradient(180deg, #f59e0b 0%, #d97706 100%)' :
                                               day.rate > 0 ? 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)' :
                                               'rgba(255, 255, 255, 0.1)'
                                  }}
                                  title={`${day.month} ${day.day}: ${day.completed}/${day.totalGoals} (${day.rate}%)`}
                                >
                                  <span className="rate-value">{day.rate}%</span>
                                </div>
                                <div className="rate-label">
                                  {idx % 5 === 0 ? `${day.month} ${day.day}` : day.day}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="rate-legend">
                            <div className="legend-item">
                              <div className="legend-color" style={{ background: '#10b981' }}></div>
                              <span>80-100% (Excellent)</span>
                            </div>
                            <div className="legend-item">
                              <div className="legend-color" style={{ background: '#f59e0b' }}></div>
                              <span>50-79% (Good)</span>
                            </div>
                            <div className="legend-item">
                              <div className="legend-color" style={{ background: '#ef4444' }}></div>
                              <span>1-49% (Needs Work)</span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
                
                {/* Weekly Comparison */}
                <div className="analytics-section">
                  <h3 className="analytics-subtitle">Weekly Comparison</h3>
                  <div className="weekly-comparison">
                    {(() => {
                      const weeks = [];
                      const today = new Date();
                      
                      for (let w = 3; w >= 0; w--) {
                        let totalCompletions = 0;
                        let possibleCompletions = 0;
                        
                        for (let d = 0; d < 7; d++) {
                          const date = new Date(today);
                          date.setDate(date.getDate() - (w * 7 + d));
                          const dateKey = getDateKey(date);
                          
                          goals.forEach(goal => {
                            if (new Date(goal.startDate) <= date) {
                              possibleCompletions++;
                              if (goal.completions.includes(dateKey)) {
                                totalCompletions++;
                              }
                            }
                          });
                        }
                        
                        const percentage = possibleCompletions > 0 
                          ? Math.round((totalCompletions / possibleCompletions) * 100)
                          : 0;
                        
                        const startDate = new Date(today);
                        startDate.setDate(startDate.getDate() - ((w + 1) * 7 - 1));
                        const endDate = new Date(today);
                        endDate.setDate(endDate.getDate() - (w * 7));
                        
                        weeks.push({
                          label: w === 0 ? 'This Week' : 
                                 w === 1 ? 'Last Week' : 
                                 `${w + 1} Weeks Ago`,
                          totalCompletions,
                          possibleCompletions,
                          percentage,
                          dateRange: `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                        });
                      }
                      
                      return weeks.reverse().map((week, idx) => (
                        <div key={idx} className="week-card">
                          <div className="week-header">
                            <h4>{week.label}</h4>
                            <span className="week-date">{week.dateRange}</span>
                          </div>
                          <div className="week-progress">
                            <div 
                              className="week-progress-bar"
                              style={{ width: `${week.percentage}%` }}
                            >
                              <span className="week-percentage">{week.percentage}%</span>
                            </div>
                          </div>
                          <div className="week-stats">
                            <span>{week.totalCompletions} completed</span>
                            <span>{week.possibleCompletions} total tasks</span>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
                
                {/* Time-based Analysis */}
                <div className="analytics-section">
                  <h3 className="analytics-subtitle">Day of Week Performance</h3>
                  <div className="day-analysis">
                    {(() => {
                      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                      const dayStats = dayNames.map((name, dayIndex) => {
                        let totalCompletions = 0;
                        let totalPossible = 0;
                        
                        goals.forEach(goal => {
                          goal.completions.forEach(completion => {
                            const date = new Date(completion);
                            if (date.getDay() === dayIndex) {
                              totalCompletions++;
                            }
                          });
                          
                          const start = new Date(goal.startDate);
                          const today = new Date();
                          let currentDate = new Date(start);
                          
                          while (currentDate <= today) {
                            if (currentDate.getDay() === dayIndex) {
                              totalPossible++;
                            }
                            currentDate.setDate(currentDate.getDate() + 1);
                          }
                        });
                        
                        const percentage = totalPossible > 0 
                          ? Math.round((totalCompletions / totalPossible) * 100)
                          : 0;
                        
                        return {
                          name,
                          completions: totalCompletions,
                          possible: totalPossible,
                          percentage
                        };
                      });
                      
                      const maxPercentage = Math.max(...dayStats.map(d => d.percentage), 100);
                      const bestDay = dayStats.reduce((best, day) => 
                        day.percentage > best.percentage ? day : best
                      , dayStats[0]);
                      
                      return (
                        <>
                          <div className="day-bars">
                            {dayStats.map((day, idx) => (
                              <div key={idx} className="day-bar-container">
                                <div className="day-name">{day.name.slice(0, 3)}</div>
                                <div className="day-bar-track">
                                  <div 
                                    className={`day-bar ${day.name === bestDay.name ? 'best-day' : ''}`}
                                    style={{ 
                                      height: `${(day.percentage / maxPercentage) * 100}%`
                                    }}
                                  >
                                    <span className="day-percentage">{day.percentage}%</span>
                                  </div>
                                </div>
                                <div className="day-count">{day.completions}/{day.possible}</div>
                              </div>
                            ))}
                          </div>
                          <div className="best-day-badge">
                            🌟 Your best day is <strong>{bestDay.name}</strong> with {bestDay.percentage}% completion rate
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
                
                {/* Individual Goal Performance */}
                <div className="analytics-section">
                  <h3 className="analytics-subtitle">Goal Performance Comparison</h3>
                  <div className="goal-performance">
                    {goals.map(goal => {
                      const streaks = calculateStreak(goal.completions, goal.startDate);
                      const percentage = getCompletionPercentage(goal.completions, goal.startDate);
                      const daysSinceStart = Math.floor((new Date() - new Date(goal.startDate)) / (1000 * 60 * 60 * 24)) + 1;
                      const last7Days = (() => {
                        let completed = 0;
                        for (let i = 0; i < 7; i++) {
                          const date = new Date();
                          date.setDate(date.getDate() - i);
                          if (goal.completions.includes(getDateKey(date))) {
                            completed++;
                          }
                        }
                        return completed;
                      })();
                      
                      return (
                        <div key={goal.id} className="performance-card">
                          <div className="performance-header">
                            <h4>{goal.name}</h4>
                            <span className={`performance-badge priority-${goal.priority}`}>
                              {goal.priority}
                            </span>
                          </div>
                          
                          <div className="performance-metrics">
                            <div className="metric-row">
                              <span className="metric-label">Overall Completion</span>
                              <div className="metric-bar-container">
                                <div 
                                  className="metric-bar"
                                  style={{ width: `${percentage}%` }}
                                />
                                <span className="metric-value">{percentage}%</span>
                              </div>
                            </div>
                            
                            <div className="metric-grid">
                              <div className="metric-item">
                                <span className="metric-icon">📅</span>
                                <div>
                                  <div className="metric-number">{daysSinceStart}</div>
                                  <div className="metric-text">Days Tracked</div>
                                </div>
                              </div>
                              
                              <div className="metric-item">
                                <span className="metric-icon">✅</span>
                                <div>
                                  <div className="metric-number">{goal.completions.length}</div>
                                  <div className="metric-text">Total Completions</div>
                                </div>
                              </div>
                              
                              <div className="metric-item">
                                <span className="metric-icon">🔥</span>
                                <div>
                                  <div className="metric-number">{streaks.current}</div>
                                  <div className="metric-text">Current Streak</div>
                                </div>
                              </div>
                              
                              <div className="metric-item">
                                <span className="metric-icon">📈</span>
                                <div>
                                  <div className="metric-number">{last7Days}/7</div>
                                  <div className="metric-text">Last 7 Days</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Overall Statistics */}
                <div className="analytics-section">
                  <h3 className="analytics-subtitle">Overall Statistics</h3>
                  <div className="overall-stats">
                    {(() => {
                      const totalCompletions = goals.reduce((sum, goal) => sum + goal.completions.length, 0);
                      const totalPossibleDays = goals.reduce((sum, goal) => {
                        const days = Math.floor((new Date() - new Date(goal.startDate)) / (1000 * 60 * 60 * 24)) + 1;
                        return sum + days;
                      }, 0);
                      const overallRate = totalPossibleDays > 0 ? Math.round((totalCompletions / totalPossibleDays) * 100) : 0;
                      
                      const allStreaks = goals.map(g => calculateStreak(g.completions, g.startDate));
                      const totalCurrentStreak = allStreaks.reduce((sum, s) => sum + s.current, 0);
                      const avgStreak = goals.length > 0 ? Math.round(totalCurrentStreak / goals.length) : 0;
                      
                      const today = getDateKey(new Date());
                      const completedToday = goals.filter(g => g.completions.includes(today)).length;
                      const todayRate = goals.length > 0 ? Math.round((completedToday / goals.length) * 100) : 0;
                      
                      return (
                        <div className="overall-grid">
                          <div className="overall-card">
                            <div className="overall-icon" style={{ background: '#6366f1' }}>📊</div>
                            <div className="overall-content">
                              <div className="overall-value">{overallRate}%</div>
                              <div className="overall-label">Overall Success Rate</div>
                              <div className="overall-detail">{totalCompletions} of {totalPossibleDays} tasks completed</div>
                            </div>
                          </div>
                          
                          <div className="overall-card">
                            <div className="overall-icon" style={{ background: '#10b981' }}>📈</div>
                            <div className="overall-content">
                              <div className="overall-value">{avgStreak}</div>
                              <div className="overall-label">Average Current Streak</div>
                              <div className="overall-detail">Across all {goals.length} goals</div>
                            </div>
                          </div>
                          
                          <div className="overall-card">
                            <div className="overall-icon" style={{ background: '#f59e0b' }}>🎯</div>
                            <div className="overall-content">
                              <div className="overall-value">{todayRate}%</div>
                              <div className="overall-label">Today's Progress</div>
                              <div className="overall-detail">{completedToday} of {goals.length} goals completed</div>
                            </div>
                          </div>
                          
                          <div className="overall-card">
                            <div className="overall-icon" style={{ background: '#ef4444' }}>⏱️</div>
                            <div className="overall-content">
                              <div className="overall-value">
                                {Math.max(...goals.map(g => Math.floor((new Date() - new Date(g.startDate)) / (1000 * 60 * 60 * 24))))}
                              </div>
                              <div className="overall-label">Longest Tracked Goal</div>
                              <div className="overall-detail">Days since start</div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <TrendingUp size={64} />
                <h3>No analytics available</h3>
                <p>Create goals and start tracking to see detailed analytics</p>
              </div>
            )}
          </div>
        )}
        
        {/* History View */}
        {activeView === 'history' && (
          <div className="history-view">
            <h2 className="section-title">Goal History</h2>
            
            {goals.length > 0 ? (
              <div className="history-content">
                {goals.map(goal => {
                  const streaks = calculateStreak(goal.completions, goal.startDate);
                  const percentage = getCompletionPercentage(goal.completions, goal.startDate);
                  const daysSinceStart = Math.floor((new Date() - new Date(goal.startDate)) / (1000 * 60 * 60 * 24));
                  
                  return (
                    <div key={goal.id} className="history-card">
                      <div className="history-header">
                        <h3>{goal.name}</h3>
                        <span className="history-badge">{goal.priority} priority</span>
                      </div>
                      
                      <div className="history-stats">
                        <div className="history-stat">
                          <span className="history-stat-label">Started</span>
                          <span className="history-stat-value">{new Date(goal.startDate).toLocaleDateString()}</span>
                        </div>
                        <div className="history-stat">
                          <span className="history-stat-label">Days Active</span>
                          <span className="history-stat-value">{daysSinceStart} days</span>
                        </div>
                        <div className="history-stat">
                          <span className="history-stat-label">Total Completions</span>
                          <span className="history-stat-value">{goal.completions.length}</span>
                        </div>
                        <div className="history-stat">
                          <span className="history-stat-label">Best Streak</span>
                          <span className="history-stat-value">{streaks.longest} days</span>
                        </div>
                        <div className="history-stat">
                          <span className="history-stat-label">Success Rate</span>
                          <span className="history-stat-value">{percentage}%</span>
                        </div>
                      </div>
                      
                      <ProgressChart 
                        completions={goal.completions} 
                        startDate={goal.startDate}
                        type="monthly"
                      />
                    </div>
                  );
                })}
                
                <div className="most-consistent">
                  <h3>🏆 Most Consistent Goal</h3>
                  {(() => {
                    const bestGoal = goals.reduce((best, goal) => {
                      const percentage = getCompletionPercentage(goal.completions, goal.startDate);
                      const bestPercentage = getCompletionPercentage(best.completions, best.startDate);
                      return percentage > bestPercentage ? goal : best;
                    }, goals[0]);
                    
                    return (
                      <div className="best-goal">
                        <h4>{bestGoal.name}</h4>
                        <p>{getCompletionPercentage(bestGoal.completions, bestGoal.startDate)}% completion rate</p>
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <Calendar size={64} />
                <h3>No history yet</h3>
                <p>Start tracking goals to see your progress history</p>
              </div>
            )}
          </div>
        )}
        
        {/* Add Goal Modal */}
        {showAddGoal && (
          <div className="modal-overlay" onClick={() => setShowAddGoal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Create New Goal</h2>
              
              <div className="form-group">
                <label>Goal Name</label>
                <input
                  type="text"
                  placeholder="e.g., Workout, Study DSA, Read Book"
                  value={newGoal.name}
                  onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
                  onKeyPress={(e) => e.key === 'Enter' && addGoal()}
                  autoFocus
                />
              </div>
              
              <div className="form-group">
                <label>Priority</label>
                <div className="priority-options">
                  {['high', 'medium', 'low'].map(priority => (
                    <button
                      key={priority}
                      className={`priority-btn priority-${priority} ${newGoal.priority === priority ? 'active' : ''}`}
                      onClick={() => setNewGoal({ ...newGoal, priority })}
                    >
                      {priority}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="form-group">
                <label>Deadline (Optional)</label>
                <input
                  type="date"
                  value={newGoal.deadline}
                  onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                  min={getDateKey(new Date())}
                />
              </div>
              
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowAddGoal(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={addGoal}>
                  Create Goal
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Delete Confirmation Modal */}
        {deleteConfirm.show && (
          <div className="modal-overlay" onClick={cancelDelete}>
            <div className="modal delete-modal" onClick={(e) => e.stopPropagation()}>
              <div className="delete-modal-icon">
                <Trash2 size={48} />
              </div>
              <h2>Delete Goal?</h2>
              <p className="delete-modal-text">
                Are you sure you want to delete <strong>"{deleteConfirm.goalName}"</strong>?
              </p>
              <p className="delete-modal-warning">
                This will permanently delete all progress data and cannot be undone.
              </p>
              
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={cancelDelete}>
                  Cancel
                </button>
                <button className="btn btn-danger" onClick={confirmDelete}>
                  <Trash2 size={18} />
                  Delete Goal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      )}
      
      <style jsx>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        .app {
          font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
          min-height: 100vh;
          transition: all 0.3s ease;
        }
        
        .app.dark {
          background: linear-gradient(135deg, #0f0f1e 0%, #1a1a2e 50%, #16213e 100%);
          color: #e0e0e0;
        }
        
        .app.light {
          background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 50%, #dee2e6 100%);
          color: #1a1a2e;
        }
        
        .container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 2rem;
          animation: fadeIn 0.6s ease;
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        /* Header */
        .header {
          margin-bottom: 2rem;
          animation: slideDown 0.6s ease;
        }
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .brand {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        
        .brand h1 {
          font-size: 2.5rem;
          font-weight: 800;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: -0.5px;
        }
        
        .brand svg {
          color: #667eea;
          filter: drop-shadow(0 0 10px rgba(102, 126, 234, 0.5));
        }
        
        .header-actions {
          display: flex;
          gap: 0.5rem;
        }
        
        .icon-btn {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          border: none;
          background: rgba(102, 126, 234, 0.1);
          color: #667eea;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }
        
        .icon-btn:hover {
          background: rgba(102, 126, 234, 0.2);
          transform: translateY(-2px);
        }
        
        /* Navigation */
        .nav {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
          background: rgba(255, 255, 255, 0.05);
          padding: 0.5rem;
          border-radius: 16px;
          backdrop-filter: blur(10px);
          animation: slideUp 0.6s ease 0.2s both;
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .nav-btn {
          flex: 1;
          padding: 0.75rem 1.5rem;
          border: none;
          background: transparent;
          color: inherit;
          font-size: 1rem;
          font-weight: 500;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
          font-family: 'Outfit', sans-serif;
        }
        
        .nav-btn:hover {
          background: rgba(255, 255, 255, 0.08);
        }
        
        .nav-btn.active {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }
        
        /* Dashboard */
        .dashboard {
          animation: fadeIn 0.6s ease 0.3s both;
        }
        
        .motivational-banner {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 2rem;
          border-radius: 20px;
          text-align: center;
          margin-bottom: 2rem;
          box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
          animation: pulse 2s ease-in-out infinite;
        }
        
        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
          }
          50% {
            box-shadow: 0 8px 32px rgba(102, 126, 234, 0.5);
          }
        }
        
        .motivational-banner h2 {
          color: white;
          font-size: 1.75rem;
          font-weight: 700;
        }
        
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          margin-bottom: 3rem;
        }
        
        .stat-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          padding: 1.5rem;
          display: flex;
          align-items: center;
          gap: 1.5rem;
          transition: all 0.3s ease;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .stat-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
          border-color: rgba(102, 126, 234, 0.3);
        }
        
        .stat-card-icon {
          width: 60px;
          height: 60px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        
        .stat-card-content {
          flex: 1;
        }
        
        .stat-card-value {
          font-size: 2rem;
          font-weight: 700;
          margin-bottom: 0.25rem;
        }
        
        .stat-card-label {
          font-size: 0.875rem;
          opacity: 0.7;
          font-weight: 500;
        }
        
        /* Section Title */
        .section-title {
          font-size: 1.75rem;
          font-weight: 700;
          margin-bottom: 1.5rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        /* Charts Section */
        .charts-section {
          margin-bottom: 3rem;
        }
        
        .charts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
          gap: 2rem;
        }
        
        .chart-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          padding: 2rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .chart-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
        }
        
        .chart-card h3 {
          font-size: 1.25rem;
          margin-bottom: 1.5rem;
          font-weight: 600;
        }
        
        /* Circular Progress */
        .circular-progress {
          position: relative;
          margin: 2rem auto;
        }
        
        .progress-ring-bg {
          fill: none;
          stroke: rgba(255, 255, 255, 0.1);
          stroke-width: 8;
        }
        
        .progress-ring {
          fill: none;
          stroke: url(#gradient);
          stroke-width: 8;
          stroke-linecap: round;
          transform: rotate(-90deg);
          transform-origin: 50% 50%;
          transition: stroke-dashoffset 1s ease;
        }
        
        .progress-text {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          text-align: center;
        }
        
        .progress-value {
          font-size: 2rem;
          font-weight: 700;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        /* Progress Chart */
        .progress-chart {
          margin-top: 2rem;
        }
        
        .chart-title {
          font-size: 0.875rem;
          font-weight: 600;
          margin-bottom: 1rem;
          opacity: 0.7;
        }
        
        .chart-bars {
          display: flex;
          gap: 0.5rem;
          align-items: flex-end;
          height: 120px;
        }
        
        .chart-bar-wrapper {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
        }
        
        .chart-bar {
          width: 100%;
          border-radius: 8px 8px 0 0;
          transition: all 0.3s ease;
        }
        
        .chart-bar.completed {
          background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
          box-shadow: 0 -4px 12px rgba(102, 126, 234, 0.4);
        }
        
        .chart-bar.empty {
          background: rgba(255, 255, 255, 0.1);
        }
        
        .chart-bar-wrapper:hover .chart-bar {
          transform: scaleY(1.05);
        }
        
        .chart-label {
          font-size: 0.75rem;
          opacity: 0.6;
          font-weight: 500;
        }
        
        /* Goals View */
        .goals-view {
          animation: fadeIn 0.6s ease 0.3s both;
        }
        
        .goals-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
        }
        
        .filters {
          display: flex;
          gap: 2rem;
          margin-bottom: 2rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          backdrop-filter: blur(10px);
        }
        
        .filter-group {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        
        .filter-group label {
          font-weight: 500;
          font-size: 0.875rem;
          opacity: 0.8;
        }
        
        .filter-group select {
          padding: 0.5rem 1rem;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.05);
          color: inherit;
          font-family: 'Outfit', sans-serif;
          font-size: 0.875rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        
        .filter-group select:hover {
          border-color: rgba(102, 126, 234, 0.5);
        }
        
        .filter-group select:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
        }
        
        .goals-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(450px, 1fr));
          gap: 2rem;
        }
        
        /* Goal Card */
        .goal-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border-radius: 24px;
          padding: 2rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
          animation: scaleIn 0.4s ease;
        }
        
        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .goal-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
          border-color: rgba(102, 126, 234, 0.3);
        }
        
        .goal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1.5rem;
        }
        
        .goal-title-section {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
          flex: 1;
        }
        
        .complete-btn {
          width: 36px;
          height: 36px;
          min-width: 36px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.3);
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
          color: white;
        }
        
        .complete-btn:hover {
          border-color: #667eea;
          background: rgba(102, 126, 234, 0.2);
        }
        
        .complete-btn.completed {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-color: #667eea;
          animation: checkPop 0.3s ease;
        }
        
        @keyframes checkPop {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
          }
        }
        
        .goal-title {
          font-size: 1.25rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }
        
        .goal-meta {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        
        .priority-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          color: white;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .deadline-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          background: rgba(255, 255, 255, 0.1);
        }
        
        .deadline-badge.urgent {
          background: #ef4444;
          color: white;
          animation: urgentPulse 2s ease-in-out infinite;
        }
        
        @keyframes urgentPulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        
        .delete-btn {
          width: 36px;
          height: 36px;
          border-radius: 12px;
          border: none;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }
        
        .delete-btn:hover {
          background: rgba(239, 68, 68, 0.2);
          transform: scale(1.05);
        }
        
        .goal-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        
        .stat {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
        }
        
        .stat-icon {
          font-size: 1.5rem;
        }
        
        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          line-height: 1;
        }
        
        .stat-label {
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.25rem;
        }
        
        /* Heatmap */
        .heatmap-container {
          margin-top: 1.5rem;
        }
        
        .heatmap-label {
          font-size: 0.75rem;
          font-weight: 600;
          margin-bottom: 0.75rem;
          opacity: 0.7;
        }
        
        .heatmap-grid {
          display: flex;
          gap: 3px;
          overflow-x: auto;
          padding: 0.5rem 0;
        }
        
        .heatmap-week {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        
        .heatmap-day {
          width: 12px;
          height: 12px;
          border-radius: 2px;
          background: rgba(255, 255, 255, 0.1);
          transition: all 0.2s ease;
        }
        
        .heatmap-day:hover {
          transform: scale(1.2);
          box-shadow: 0 0 8px rgba(102, 126, 234, 0.6);
        }
        
        .heatmap-day.completed {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          box-shadow: 0 0 4px rgba(102, 126, 234, 0.4);
        }
        
        .heatmap-day.future,
        .heatmap-day.before-start {
          background: rgba(255, 255, 255, 0.03);
        }
        
        .heatmap-legend {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 0.75rem;
          font-size: 0.75rem;
          opacity: 0.6;
        }
        
        .legend-box {
          width: 12px;
          height: 12px;
          border-radius: 2px;
        }
        
        .legend-box.empty {
          background: rgba(255, 255, 255, 0.1);
        }
        
        .legend-box.completed {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        
        /* History View */
        .history-view {
          animation: fadeIn 0.6s ease 0.3s both;
        }
        
        /* Analytics View */
        .analytics-view {
          animation: fadeIn 0.6s ease 0.3s both;
        }
        
        .analytics-section {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          padding: 2rem;
          margin-bottom: 2rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .analytics-section:hover {
          border-color: rgba(102, 126, 234, 0.3);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        }
        
        .analytics-subtitle {
          font-size: 1.25rem;
          font-weight: 600;
          margin-bottom: 1.5rem;
          color: #667eea;
        }
        
        /* Daily Completion Rate Chart */
        .daily-completion-chart {
          margin-top: 1.5rem;
        }
        
        .completion-rate-chart {
          display: flex;
          gap: 4px;
          align-items: flex-end;
          height: 250px;
          padding: 1rem;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          overflow-x: auto;
        }
        
        .rate-bar-wrapper {
          flex: 1;
          min-width: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          height: 100%;
        }
        
        .rate-bar {
          width: 100%;
          border-radius: 6px 6px 0 0;
          transition: all 0.3s ease;
          position: relative;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 0.25rem;
          min-height: 30px;
          cursor: pointer;
        }
        
        .rate-bar:hover {
          transform: scaleY(1.05);
          filter: brightness(1.2);
        }
        
        .rate-value {
          font-size: 0.65rem;
          font-weight: 700;
          color: white;
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        
        .rate-bar:hover .rate-value {
          opacity: 1;
        }
        
        .rate-label {
          font-size: 0.7rem;
          opacity: 0.6;
          text-align: center;
          margin-top: auto;
        }
        
        .rate-legend {
          display: flex;
          gap: 2rem;
          justify-content: center;
          margin-top: 1.5rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
        }
        
        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
        }
        
        .legend-color {
          width: 20px;
          height: 20px;
          border-radius: 4px;
        }
        
        /* Weekly Comparison */
        .weekly-comparison {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
        }
        
        .week-card {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 1.5rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .week-card:hover {
          transform: translateY(-3px);
          border-color: rgba(102, 126, 234, 0.5);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        }
        
        .week-header {
          margin-bottom: 1rem;
        }
        
        .week-header h4 {
          font-size: 1.1rem;
          font-weight: 600;
          margin-bottom: 0.25rem;
        }
        
        .week-date {
          font-size: 0.75rem;
          opacity: 0.6;
        }
        
        .week-progress {
          height: 40px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          overflow: hidden;
          margin-bottom: 1rem;
          position: relative;
        }
        
        .week-progress-bar {
          height: 100%;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding-right: 1rem;
          transition: width 1s ease;
          position: relative;
          overflow: hidden;
        }
        
        .week-progress-bar::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
          animation: shimmer 2s infinite;
        }
        
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        
        .week-percentage {
          font-weight: 700;
          font-size: 0.875rem;
          color: white;
          z-index: 1;
        }
        
        .week-stats {
          display: flex;
          justify-content: space-between;
          font-size: 0.875rem;
          opacity: 0.8;
        }
        
        /* Day of Week Analysis */
        .day-analysis {
          margin-top: 1.5rem;
        }
        
        .day-bars {
          display: flex;
          gap: 1rem;
          align-items: flex-end;
          height: 300px;
          padding: 1rem;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          margin-bottom: 1.5rem;
        }
        
        .day-bar-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          height: 100%;
        }
        
        .day-name {
          font-size: 0.875rem;
          font-weight: 600;
          opacity: 0.8;
        }
        
        .day-bar-track {
          flex: 1;
          width: 100%;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }
        
        .day-bar {
          width: 100%;
          max-width: 60px;
          background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
          border-radius: 8px 8px 0 0;
          transition: all 0.4s ease;
          position: relative;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 0.5rem;
          min-height: 40px;
          cursor: pointer;
        }
        
        .day-bar:hover {
          transform: scaleY(1.05);
          filter: brightness(1.2);
        }
        
        .day-bar.best-day {
          background: linear-gradient(180deg, #10b981 0%, #059669 100%);
          box-shadow: 0 -4px 20px rgba(16, 185, 129, 0.5);
          animation: bestDayPulse 2s ease-in-out infinite;
        }
        
        @keyframes bestDayPulse {
          0%, 100% {
            box-shadow: 0 -4px 20px rgba(16, 185, 129, 0.5);
          }
          50% {
            box-shadow: 0 -8px 30px rgba(16, 185, 129, 0.8);
          }
        }
        
        .day-percentage {
          font-size: 0.75rem;
          font-weight: 700;
          color: white;
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        
        .day-bar:hover .day-percentage {
          opacity: 1;
        }
        
        .day-count {
          font-size: 0.75rem;
          opacity: 0.6;
        }
        
        .best-day-badge {
          text-align: center;
          padding: 1rem;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          border-radius: 12px;
          font-size: 1rem;
          color: white;
        }
        
        .best-day-badge strong {
          font-weight: 700;
        }
        
        /* Goal Performance Comparison */
        .goal-performance {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        
        .performance-card {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 1.5rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .performance-card:hover {
          transform: translateX(5px);
          border-color: rgba(102, 126, 234, 0.5);
          box-shadow: -4px 0 16px rgba(102, 126, 234, 0.2);
        }
        
        .performance-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }
        
        .performance-header h4 {
          font-size: 1.1rem;
          font-weight: 600;
        }
        
        .performance-badge {
          padding: 0.5rem 1rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .performance-badge.priority-high {
          background: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }
        
        .performance-badge.priority-medium {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .performance-badge.priority-low {
          background: rgba(16, 185, 129, 0.2);
          color: #10b981;
        }
        
        .performance-metrics {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        
        .metric-row {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        
        .metric-label {
          font-size: 0.875rem;
          font-weight: 600;
          opacity: 0.8;
        }
        
        .metric-bar-container {
          position: relative;
          height: 32px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          overflow: hidden;
        }
        
        .metric-bar {
          height: 100%;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          transition: width 1s ease;
        }
        
        .metric-value {
          position: absolute;
          right: 1rem;
          top: 50%;
          transform: translateY(-50%);
          font-weight: 700;
          font-size: 0.875rem;
          color: white;
          z-index: 1;
        }
        
        .metric-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 1rem;
        }
        
        .metric-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
        }
        
        .metric-icon {
          font-size: 1.5rem;
        }
        
        .metric-number {
          font-size: 1.25rem;
          font-weight: 700;
          line-height: 1;
        }
        
        .metric-text {
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.25rem;
        }
        
        /* Overall Statistics */
        .overall-stats {
          margin-top: 1.5rem;
        }
        
        .overall-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1.5rem;
        }
        
        .overall-card {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          padding: 2rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .overall-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
        }
        
        .overall-icon {
          width: 70px;
          height: 70px;
          min-width: 70px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          color: white;
        }
        
        .overall-content {
          flex: 1;
        }
        
        .overall-value {
          font-size: 2.5rem;
          font-weight: 800;
          line-height: 1;
          margin-bottom: 0.5rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .overall-label {
          font-size: 0.875rem;
          font-weight: 600;
          margin-bottom: 0.25rem;
          opacity: 0.9;
        }
        
        .overall-detail {
          font-size: 0.75rem;
          opacity: 0.6;
        }
        
        .history-view {
          animation: fadeIn 0.6s ease 0.3s both;
        }
        
        .history-content {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }
        
        .history-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          padding: 2rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        
        .history-card:hover {
          border-color: rgba(102, 126, 234, 0.3);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        }
        
        .history-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }
        
        .history-header h3 {
          font-size: 1.5rem;
          font-weight: 600;
        }
        
        .history-badge {
          padding: 0.5rem 1rem;
          border-radius: 20px;
          background: rgba(102, 126, 234, 0.2);
          font-size: 0.875rem;
          font-weight: 500;
        }
        
        .history-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }
        
        .history-stat {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        
        .history-stat-label {
          font-size: 0.875rem;
          opacity: 0.7;
          font-weight: 500;
        }
        
        .history-stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .most-consistent {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 2rem;
          border-radius: 20px;
          text-align: center;
          box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
        }
        
        .most-consistent h3 {
          color: white;
          font-size: 1.5rem;
          margin-bottom: 1rem;
        }
        
        .best-goal h4 {
          color: white;
          font-size: 1.25rem;
          margin-bottom: 0.5rem;
        }
        
        .best-goal p {
          color: rgba(255, 255, 255, 0.9);
          font-size: 1rem;
        }
        
        /* Buttons */
        .btn {
          padding: 0.75rem 1.5rem;
          border-radius: 12px;
          border: none;
          font-family: 'Outfit', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        
        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }
        
        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
        }
        
        .btn-secondary {
          background: rgba(255, 255, 255, 0.1);
          color: inherit;
        }
        
        .btn-secondary:hover {
          background: rgba(255, 255, 255, 0.15);
        }
        
        /* Modal */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          animation: fadeIn 0.3s ease;
        }
        
        .modal {
          background: #1a1a2e;
          border-radius: 24px;
          padding: 2rem;
          width: 90%;
          max-width: 500px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          animation: scaleIn 0.3s ease;
        }
        
        .modal h2 {
          font-size: 1.75rem;
          font-weight: 700;
          margin-bottom: 1.5rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .form-group {
          margin-bottom: 1.5rem;
        }
        
        .form-group label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
          opacity: 0.9;
        }
        
        .form-group input {
          width: 100%;
          padding: 0.875rem;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.05);
          color: inherit;
          font-family: 'Outfit', sans-serif;
          font-size: 1rem;
          transition: all 0.3s ease;
        }
        
        .form-group input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
        }
        
        .priority-options {
          display: flex;
          gap: 0.75rem;
        }
        
        .priority-btn {
          flex: 1;
          padding: 0.75rem;
          border-radius: 12px;
          border: 2px solid transparent;
          background: rgba(255, 255, 255, 0.05);
          color: inherit;
          font-family: 'Outfit', sans-serif;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          text-transform: capitalize;
        }
        
        .priority-btn:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        
        .priority-btn.active {
          border-color: currentColor;
          transform: scale(1.05);
        }
        
        .priority-btn.priority-high {
          color: #ef4444;
        }
        
        .priority-btn.priority-medium {
          color: #f59e0b;
        }
        
        .priority-btn.priority-low {
          color: #10b981;
        }
        
        .modal-actions {
          display: flex;
          gap: 1rem;
          margin-top: 2rem;
        }
        
        .modal-actions .btn {
          flex: 1;
        }
        
        /* Delete Confirmation Modal */
        .delete-modal {
          text-align: center;
        }
        
        .delete-modal-icon {
          width: 80px;
          height: 80px;
          margin: 0 auto 1.5rem;
          border-radius: 50%;
          background: rgba(239, 68, 68, 0.1);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ef4444;
        }
        
        .delete-modal h2 {
          margin-bottom: 1rem;
        }
        
        .delete-modal-text {
          font-size: 1rem;
          margin-bottom: 0.75rem;
          opacity: 0.9;
        }
        
        .delete-modal-text strong {
          color: #667eea;
          font-weight: 600;
        }
        
        .delete-modal-warning {
          font-size: 0.875rem;
          opacity: 0.7;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background: rgba(239, 68, 68, 0.1);
          border-radius: 8px;
          border-left: 3px solid #ef4444;
        }
        
        .btn-danger {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
        }
        
        .btn-danger:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.6);
        }
        
        /* Empty State */
        .empty-state {
          text-align: center;
          padding: 4rem 2rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 20px;
          border: 1px dashed rgba(255, 255, 255, 0.2);
        }
        
        .empty-state svg {
          opacity: 0.3;
          margin-bottom: 1.5rem;
        }
        
        .empty-state h3 {
          font-size: 1.5rem;
          margin-bottom: 0.5rem;
        }
        
        .empty-state p {
          opacity: 0.7;
          margin-bottom: 2rem;
        }
        
        /* Responsive Design */
        @media (max-width: 768px) {
          .container {
            padding: 1rem;
          }
          
          .brand h1 {
            font-size: 1.75rem;
          }
          
          .nav {
            flex-direction: column;
            gap: 0.5rem;
          }
          
          .stats-grid {
            grid-template-columns: 1fr;
          }
          
          .charts-grid {
            grid-template-columns: 1fr;
          }
          
          .goals-grid {
            grid-template-columns: 1fr;
          }
          
          .filters {
            flex-direction: column;
            gap: 1rem;
          }
          
          .goal-stats {
            grid-template-columns: 1fr;
          }
          
          .history-stats {
            grid-template-columns: repeat(2, 1fr);
          }
          
          /* Analytics Mobile */
          .completion-rate-chart {
            height: 200px;
            padding: 0.5rem;
          }
          
          .rate-legend {
            flex-direction: column;
            gap: 0.75rem;
          }
          
          .weekly-comparison {
            grid-template-columns: 1fr;
          }
          
          .day-bars {
            height: 250px;
            gap: 0.5rem;
          }
          
          .day-bar {
            max-width: 40px;
          }
          
          .metric-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          
          .overall-grid {
            grid-template-columns: 1fr;
          }
        }
        
        /* Light Mode Adjustments */
        .app.light .goal-card,
        .app.light .stat-card,
        .app.light .chart-card,
        .app.light .history-card,
        .app.light .nav,
        .app.light .filters {
          background: rgba(0, 0, 0, 0.03);
          border-color: rgba(0, 0, 0, 0.1);
        }
        
        .app.light .modal {
          background: #ffffff;
        }
        
        .app.light .form-group input,
        .app.light .filter-group select {
          background: rgba(0, 0, 0, 0.05);
          border-color: rgba(0, 0, 0, 0.1);
        }
        
        .app.light .icon-btn {
          background: rgba(102, 126, 234, 0.1);
        }
        
        .app.light .heatmap-day {
          background: rgba(0, 0, 0, 0.05);
        }
        
        .app.light .chart-bar.empty {
          background: rgba(0, 0, 0, 0.05);
        }
        
        /* Loading State */
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          gap: 1.5rem;
        }
        
        .loading-spinner {
          width: 60px;
          height: 60px;
          border: 4px solid rgba(102, 126, 234, 0.2);
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        
        .loading-container p {
          font-size: 1.1rem;
          opacity: 0.8;
        }
        
        /* Scrollbar Styling */
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
        }
        
        ::-webkit-scrollbar-thumb {
          background: rgba(102, 126, 234, 0.5);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(102, 126, 234, 0.7);
        }
      `}</style>
      
      {/* SVG Gradient Definition */}
      <svg width="0" height="0">
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#667eea" />
            <stop offset="100%" stopColor="#764ba2" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export default GoalTracker;