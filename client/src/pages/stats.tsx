import { useState } from 'react';
import { useBooks, type Book, type Session } from '@/lib/use-books-api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { ArrowLeft, Clock, TrendingUp, BookOpen, Calendar, Sun, CloudRain, Snowflake, Leaf, Star } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format, subDays, startOfDay, isSameDay, isSameYear, getMonth, isToday, startOfWeek, isSameWeek } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Stats() {
  const { books, sessions } = useBooks();

  // --- Calculations ---

  // 1. Total Time (All Time)
  const totalTimeMs = books.reduce((acc, book) => acc + book.totalTime, 0);
  const totalHours = Math.floor(totalTimeMs / (1000 * 60 * 60));
  const totalMinutes = Math.floor((totalTimeMs / (1000 * 60)) % 60);

  // 2. Breakdowns (Today, Week, Year)
  let todayMs = 0;
  let weekMs = 0;
  let yearMs = 0;

  const now = new Date();

  sessions.forEach(session => {
    const d = new Date(session.date);
    if (isToday(d)) todayMs += session.duration;
    if (isSameWeek(d, now, { weekStartsOn: 1 })) weekMs += session.duration; // Monday start
    if (isSameYear(d, now)) yearMs += session.duration;
  });

  const formatMs = (ms: number) => {
    const h = Math.floor(ms / (1000 * 60 * 60));
    const m = Math.floor((ms / (1000 * 60)) % 60);
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  // 3. Chart Data Preparation

  // A. Weekly (Current Week Monday to Sunday)
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }); // Monday
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return {
      date: d,
      label: format(d, 'EEE').toLowerCase(),
      fullDate: format(d, 'MMM d').toLowerCase(),
      minutes: 0,
    };
  });

  // B. Yearly (12 Months)
  const yearlyData = Array.from({ length: 12 }, (_, i) => ({
    month: i,
    label: format(new Date(2024, i, 1), 'MMM').toLowerCase(),
    minutes: 0,
  }));

  // C. Seasonal (4 Seasons - Spring to Winter)
  const seasonalData = [
    { id: 'spring', label: 'spring', minutes: 0, months: [2, 3, 4] },  // Mar, Apr, May
    { id: 'summer', label: 'summer', minutes: 0, months: [5, 6, 7] },  // Jun, Jul, Aug
    { id: 'autumn', label: 'autumn', minutes: 0, months: [8, 9, 10] }, // Sep, Oct, Nov
    { id: 'winter', label: 'winter', minutes: 0, months: [11, 0, 1] }, // Dec, Jan, Feb
  ];

  // Aggregate Session Data for Charts
  sessions.forEach(session => {
    const d = new Date(session.date);
    const minutes = Math.round(session.duration / (1000 * 60));

    // Weekly
    const dayStat = weeklyData.find(day => isSameDay(day.date, d));
    if (dayStat) dayStat.minutes += minutes;

    // Yearly & Seasonal (Only if same year for accuracy, or all time? Usually "Yearly" implies this year)
    if (isSameYear(d, now)) {
      // Yearly
      const month = getMonth(d);
      if (yearlyData[month]) yearlyData[month].minutes += minutes;

      // Seasonal
      const season = seasonalData.find(s => s.months.includes(month));
      if (season) season.minutes += minutes;
    }
  });

  // 4. Streak Calculation
  // Minimum 5 minutes (300,000 ms) per day to count
  const MIN_STREAK_MS = 5 * 60 * 1000;
  
  // Get all days with > 5 mins reading
  const readingDays = new Set<string>();
  const dailyTotals = new Map<string, number>();

  sessions.forEach(session => {
    const d = new Date(session.date);
    const dayKey = format(d, 'yyyy-MM-dd');
    const current = dailyTotals.get(dayKey) || 0;
    dailyTotals.set(dayKey, current + session.duration);
  });

  dailyTotals.forEach((total, dayKey) => {
    if (total >= MIN_STREAK_MS) {
      readingDays.add(dayKey);
    }
  });

  const sortedDays = Array.from(readingDays).sort();
  
  // Calculate Current Streak
  let currentStreak = 0;
  let checkDate = now;
  
  // Check today first
  if (readingDays.has(format(checkDate, 'yyyy-MM-dd'))) {
    currentStreak++;
    checkDate = subDays(checkDate, 1);
    while (readingDays.has(format(checkDate, 'yyyy-MM-dd'))) {
      currentStreak++;
      checkDate = subDays(checkDate, 1);
    }
  } else {
    // Check yesterday if today is not done yet
    checkDate = subDays(checkDate, 1);
    while (readingDays.has(format(checkDate, 'yyyy-MM-dd'))) {
      currentStreak++;
      checkDate = subDays(checkDate, 1);
    }
  }

  // Calculate Longest Streak
  let longestStreak = 0;
  let tempStreak = 0;
  let lastDate: Date | null = null;

  sortedDays.forEach(dayStr => {
    const d = new Date(dayStr);
    if (!lastDate) {
      tempStreak = 1;
    } else {
      if (isSameDay(d, subDays(lastDate, -1))) { // Consecutive (lastDate + 1 day) -- wait, logic check
         // Actually simpler: iterate sorted days. If diff is 1 day, increment. Else reset.
         // Let's use difference in days.
         const diff = (d.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
         if (Math.round(diff) === 1) {
           tempStreak++;
         } else {
           tempStreak = 1;
         }
      } else {
          tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;
    lastDate = d;
  });

  // Dynamic Y-Axis formatting helper
  const getDataMax = (data: any[]) => Math.max(...data.map(d => d.minutes));
  
  const renderChart = (data: any[], barKey: string = 'minutes') => {
    const maxVal = getDataMax(data);
    const useHours = maxVal > 120;

    const formattedData = data.map(d => ({
      ...d,
      value: useHours ? Number((d.minutes / 60).toFixed(1)) : d.minutes,
    }));

    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formattedData}>
          <XAxis 
            dataKey="label" 
            stroke="#888888" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
          />
          <YAxis 
            stroke="#888888" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
            tickFormatter={(value) => `${value}${useHours ? 'h' : 'm'}`} 
          />
          <Tooltip 
            cursor={{ fill: 'transparent' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="rounded-lg border bg-background p-2 shadow-sm">
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        {payload[0].payload.fullDate || payload[0].payload.label}
                      </span>
                      <span className="font-bold text-muted-foreground">
                        {payload[0].value} {useHours ? 'hours' : 'mins'}
                      </span>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar 
            dataKey="value" 
            radius={[4, 4, 0, 0]} 
          >
            {formattedData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.value > 0 ? "hsl(var(--primary))" : "hsl(var(--muted))"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  };

  // Calculate most read book
  const mostReadBook = [...books].sort((a, b) => b.totalTime - a.totalTime)[0];

  // Calculate top 5 rated books
  const topRatedBooks = [...books]
    .filter(book => book.rating != null && book.rating > 0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-stone-50/50 dark:bg-zinc-950 pb-20">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto px-4 h-16 flex items-center gap-4 max-w-5xl">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="font-serif text-xl font-bold lowercase">reading stats</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl space-y-8">
        
        {/* Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sun className="w-3 h-3 text-orange-400" />
                today
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary">{formatMs(todayMs)}</div>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider">
                this week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary">{formatMs(weekMs)}</div>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider">
                this year
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary">{formatMs(yearMs)}</div>
            </CardContent>
          </Card>
           <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider">
                current streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary flex items-center gap-1">
                {currentStreak} <span className="text-sm font-sans text-muted-foreground font-normal">days</span>
              </div>
            </CardContent>
          </Card>
           <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider">
                longest streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary flex items-center gap-1">
                {longestStreak} <span className="text-sm font-sans text-muted-foreground font-normal">days</span>
              </div>
            </CardContent>
          </Card>
           <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium font-sans text-muted-foreground uppercase tracking-wider">
                total books
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary">{books.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm min-h-[400px]">
          <CardHeader>
            <CardTitle className="font-serif lowercase">activity overview</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="week" className="w-full">
              <div className="flex justify-end mb-4">
                <TabsList>
                  <TabsTrigger value="week">week</TabsTrigger>
                  <TabsTrigger value="season">season</TabsTrigger>
                  <TabsTrigger value="year">year</TabsTrigger>
                </TabsList>
              </div>
              
              <TabsContent value="week" className="h-[300px]">
                {renderChart(weeklyData)}
              </TabsContent>
              <TabsContent value="season" className="h-[300px]">
                {renderChart(seasonalData)}
              </TabsContent>
               <TabsContent value="year" className="h-[300px]">
                {renderChart(yearlyData)}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Most Read Card */}
        <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium font-sans text-muted-foreground uppercase tracking-wider">
                most read book
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold font-serif text-primary truncate">
                {mostReadBook?.title || "no data"}
              </div>
              <p className="text-xs text-muted-foreground mt-1 lowercase">
                {mostReadBook ? `${Math.floor(mostReadBook.totalTime / (1000 * 60 * 60))} hours read` : "start reading to see stats"}
              </p>
            </CardContent>
          </Card>

        {/* Top Rated Books */}
        <Card className="bg-white dark:bg-zinc-900 border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-sans text-muted-foreground uppercase tracking-wider">
              top rated books
            </CardTitle>
            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
          </CardHeader>
          <CardContent>
            {topRatedBooks.length > 0 ? (
              <div className="space-y-3">
                {topRatedBooks.map((book, index) => (
                  <div key={book.id} className="flex items-center gap-3" data-testid={`top-rated-book-${index}`}>
                    <span className="text-sm font-bold text-muted-foreground w-5">{index + 1}.</span>
                    {book.coverUrl ? (
                      <img 
                        src={book.coverUrl} 
                        alt={book.title}
                        className="w-8 h-10 object-cover rounded"
                      />
                    ) : (
                      <div className="w-8 h-10 bg-muted rounded flex items-center justify-center">
                        <BookOpen className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{book.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{book.rating?.toFixed(1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground lowercase">rate your books to see your favorites here</p>
            )}
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
