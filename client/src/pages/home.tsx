import { useState, useRef, useEffect } from 'react';
import { useBooks, type Book } from '@/lib/use-books-api';
import { useAuth } from '@/hooks/useAuth';
import { Timer } from '@/components/timer';
import { BookCard } from '@/components/book-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Link, useSearch, useLocation } from 'wouter';
import { Plus, BarChart2, BookOpen, Image as ImageIcon, Upload, Star, Layers, ChevronDown, Library, Flame, Settings, LogIn, LogOut, User, Palette, MessageSquare, ExternalLink, Wifi, WifiOff, RefreshCw, Crop, Globe, X, Book as BookIcon, Headphones, Tablet, Trophy } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { ImageCropper } from '@/components/image-cropper';
import generatedImage from '@assets/generated_images/minimalist_abstract_open_book_line_art.png';
import { cn } from '@/lib/utils';

function MonthlyReadingCalendar({ sessions, primaryColor }: { sessions: any[]; primaryColor: string }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeekSunday = new Date(year, month, 1).getDay();
  const firstDayOfWeek = firstDayOfWeekSunday === 0 ? 6 : firstDayOfWeekSunday - 1;
  
  const sessionsByDate = new Map<string, number>();
  sessions.forEach(session => {
    const sessionDate = new Date(session.date);
    if (sessionDate.getMonth() === month && sessionDate.getFullYear() === year) {
      const dateKey = sessionDate.getDate().toString();
      sessionsByDate.set(dateKey, (sessionsByDate.get(dateKey) || 0) + session.duration);
    }
  });
  
  const getColorIntensity = (ms: number) => {
    const hours = ms / (1000 * 60 * 60);
    if (hours >= 5) return 1;
    if (hours >= 4) return 0.85;
    if (hours >= 3) return 0.7;
    if (hours >= 2) return 0.55;
    if (hours >= 1) return 0.4;
    if (hours >= 0.5) return 0.25;
    if (hours > 0) return 0.15;
    return 0;
  };
  
  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    if (hours === 0 && minutes === 0) return '';
    if (hours === 0) return `${minutes}m`;
    return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
  };
  
  const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const dayNames = ['m', 't', 'w', 't', 'f', 's', 's'];
  
  const emptyCells = Array(firstDayOfWeek).fill(null);
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const allCells = [...emptyCells, ...dayCells];
  
  return (
    <div className="space-y-3">
      <h3 className="font-medium text-center lowercase">{monthNames[month]} {year}</h3>
      <div className="grid grid-cols-7 gap-1 text-center">
        {dayNames.map((day, i) => (
          <div key={i} className="text-xs text-muted-foreground font-medium py-1 lowercase">{day}</div>
        ))}
        {allCells.map((day, i) => {
          if (day === null) return <div key={`empty-${i}`} className="aspect-square" />;
          const readingMs = sessionsByDate.get(day.toString()) || 0;
          const intensity = getColorIntensity(readingMs);
          const isToday = day === now.getDate();
          const timeStr = formatTime(readingMs);
          
          return (
            <div 
              key={day}
              className={cn(
                "aspect-square rounded-md flex flex-col items-center justify-center text-xs relative group cursor-default transition-all",
                isToday && "ring-2 ring-primary ring-offset-1"
              )}
              style={{ 
                backgroundColor: intensity > 0 ? `${primaryColor}${Math.round(intensity * 255).toString(16).padStart(2, '0')}` : 'transparent',
                color: intensity > 0.5 ? 'white' : 'inherit'
              }}
              title={timeStr || 'no reading'}
            >
              <span className="font-medium">{day}</span>
              {timeStr && (
                <span className="text-[8px] opacity-80 leading-none">{timeStr}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mt-2">
        <span className="lowercase">less</span>
        <div className="flex gap-0.5">
          {[0.15, 0.3, 0.5, 0.7, 0.85, 1].map((opacity, i) => (
            <div 
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: `${primaryColor}${Math.round(opacity * 255).toString(16).padStart(2, '0')}` }}
            />
          ))}
        </div>
        <span className="lowercase">5h+</span>
      </div>
    </div>
  );
}

function SemicircularProgress({ value, max, size = 240 }: { value: number; max: number; size?: number }) {
  const percentage = Math.min((value / max) * 100, 100);
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  const minutes = Math.floor(value / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  const timeDisplay = hours > 0 ? `${hours}h ${remainingMins}m` : `${minutes}m`;
  
  return (
    <div className="relative" style={{ width: size, height: size / 2 + 40 }}>
      <svg width={size} height={size / 2 + strokeWidth} className="transform -rotate-0">
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="text-muted-foreground/20"
        />
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="text-primary transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-end" style={{ paddingBottom: size * 0.18 }}>
        <span className="text-3xl font-bold text-foreground">{timeDisplay}</span>
        <span className="text-sm text-muted-foreground lowercase">today</span>
      </div>
    </div>
  );
}

export default function Home() {
  const { books, genres, sessions, settings, streak, todayReadingTime, addBook, updateBook, deleteBook, saveSession, addGenre, updateStreakGoal, updatePrimaryColor, updateFeedbackFormUrl, updateMultiLanguage, updateCompetitionEnabled, online, pendingCount, syncing, syncChanges } = useBooks();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  
  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStreakOpen, setIsStreakOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [returnToPath, setReturnToPath] = useState<string | null>(null);
  const [isSeriesBook, setIsSeriesBook] = useState(false);
  const [selectedSeriesBook, setSelectedSeriesBook] = useState<string>('');
  
  // Form State
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [series, setSeries] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [initialHours, setInitialHours] = useState(0);
  const [initialMinutes, setInitialMinutes] = useState(0);
  const [streakGoal, setStreakGoal] = useState(settings?.streakGoalMinutes || 5);
  const [primaryColor, setPrimaryColor] = useState(settings?.primaryColor || '#1e3a5f');
  const [feedbackUrl, setFeedbackUrl] = useState(settings?.feedbackFormUrl || '');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  
  // Multi-language settings state
  const [multiLanguageEnabled, setMultiLanguageEnabled] = useState(settings?.multiLanguageEnabled === 'true');
  const [languagesList, setLanguagesList] = useState<string[]>(settings?.languages || []);
  const [newLanguage, setNewLanguage] = useState('');
  
  // Competition settings state
  const [competitionEnabled, setCompetitionEnabled] = useState(settings?.competitionEnabled === 'true');
  
  // Inline tag creation state
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366f1');
  const [showNewTagForm, setShowNewTagForm] = useState(false);
  
  // Image cropper state
  const [showCropper, setShowCropper] = useState(false);
  const [tempImageSrc, setTempImageSrc] = useState('');
  
  // Review State
  const [review, setReview] = useState('');
  const [rating, setRating] = useState(0);
  
  // Sync settings when loaded
  useEffect(() => {
    if (settings) {
      setStreakGoal(settings.streakGoalMinutes);
      setPrimaryColor(settings.primaryColor);
      setFeedbackUrl(settings.feedbackFormUrl || '');
      setMultiLanguageEnabled(settings.multiLanguageEnabled === 'true');
      setLanguagesList(settings.languages || []);
      setCompetitionEnabled(settings.competitionEnabled === 'true');
    }
  }, [settings]);
  
  // Handle ?read=, ?edit=, ?review= query parameters from library navigation
  useEffect(() => {
    if (searchString && books.length > 0) {
      const params = new URLSearchParams(searchString);
      const readBookId = params.get('read');
      const editBookId = params.get('edit');
      const reviewBookId = params.get('review');
      const returnTo = params.get('returnTo');
      
      if (returnTo) {
        setReturnToPath(returnTo);
      }
      
      if (readBookId) {
        const bookToRead = books.find(b => b.id === readBookId);
        if (bookToRead && !activeBook) {
          setActiveBook(bookToRead);
          window.history.replaceState({}, '', '/');
        }
      } else if (editBookId) {
        const bookToEdit = books.find(b => b.id === editBookId);
        if (bookToEdit) {
          openEditDialog(bookToEdit);
          window.history.replaceState({}, '', '/');
        }
      } else if (reviewBookId) {
        const bookToReview = books.find(b => b.id === reviewBookId);
        if (bookToReview) {
          openReviewDialog(bookToReview);
          window.history.replaceState({}, '', '/');
        }
      }
    }
  }, [searchString, books, activeBook]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleStartReading = (book: Book) => {
    setActiveBook(book);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSession = (duration: number) => {
    if (activeBook) {
      saveSession(activeBook.id, duration);
      setActiveBook(null);
    }
  };

  const handleToggleStatus = (book: Book) => {
    updateBook(book.id, { 
      status: book.status === 'finished' ? 'reading' : 'finished' 
    });
  };

  const openAddDialog = (asSeries = false) => {
    setEditingBookId(null);
    setIsSeriesBook(asSeries);
    setTitle('');
    setAuthor('');
    setSeries('');
    setSelectedSeriesBook('');
    setCoverUrl('');
    setSelectedGenres([]);
    setInitialHours(0);
    setInitialMinutes(0);
    setSelectedLanguage('');
    setSelectedFormat('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (book: Book) => {
    setEditingBookId(book.id);
    setIsSeriesBook(false);
    setTitle(book.title);
    setAuthor(book.author);
    setSeries(book.series || '');
    setSelectedSeriesBook('');
    setCoverUrl(book.coverUrl || '');
    setSelectedGenres(book.genres || []);
    setSelectedLanguage(book.language || '');
    setSelectedFormat(book.format || '');
    setIsDialogOpen(true);
  };

  const openReviewDialog = (book: Book) => {
    setEditingBookId(book.id);
    setReview(book.review || '');
    setRating(book.rating || 0);
    setIsReviewOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempImageSrc(reader.result as string);
        setShowCropper(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImage: string) => {
    setCoverUrl(croppedImage);
    setShowCropper(false);
    setTempImageSrc('');
  };

  const handleCropCancel = () => {
    setShowCropper(false);
    setTempImageSrc('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title && author) {
      let finalSeries = series;
      
      // If this is a series book, get the series name from the selected book
      if (isSeriesBook && selectedSeriesBook) {
        const seriesBook = books.find(b => b.id === selectedSeriesBook);
        if (seriesBook?.series) {
          finalSeries = seriesBook.series;
        }
      }
      
      // Calculate initial time in milliseconds
      const initialTimeMs = (initialHours * 60 * 60 * 1000) + (initialMinutes * 60 * 1000);
      
      if (editingBookId) {
        updateBook(editingBookId, { 
          title, 
          author, 
          series: finalSeries, 
          coverUrl, 
          genres: selectedGenres.length > 0 ? selectedGenres : null,
          language: selectedLanguage || null,
          format: selectedFormat || null
        });
        setIsDialogOpen(false);
        if (returnToPath) {
          navigate(returnToPath);
          setReturnToPath(null);
        }
      } else {
        addBook(title, author, coverUrl, finalSeries, selectedGenres.length > 0 ? selectedGenres : undefined, initialTimeMs, selectedLanguage || undefined, selectedFormat || undefined);
        setIsDialogOpen(false);
      }
    }
  };
  
  // Wait, I need to fix the submit logic properly.
  // I will update use-books.ts to accept series in addBook.
  
  // ... rest of component


  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBookId) {
      updateBook(editingBookId, { review, rating });
      setIsReviewOpen(false);
      if (returnToPath) {
        navigate(returnToPath);
        setReturnToPath(null);
      }
    }
  };

  return (
    <div className="min-h-screen pb-20 bg-stone-50/50 dark:bg-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
              <BookOpen className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-xl font-bold tracking-tight lowercase">booktime</h1>
          </div>
          
          <nav className="flex items-center gap-2">
            {/* Online/Offline Indicator */}
            {!online && (
              <div 
                className="flex items-center gap-1 px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 rounded-full text-yellow-700 dark:text-yellow-300"
                data-testid="offline-indicator"
                title="You're offline. Changes will sync when you reconnect."
              >
                <WifiOff className="w-3 h-3" />
                <span className="text-xs font-medium lowercase">offline</span>
              </div>
            )}
            {pendingCount > 0 && online && (
              <button 
                className="flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                onClick={() => syncChanges()}
                disabled={syncing}
                data-testid="sync-button"
                title={`${pendingCount} changes pending sync`}
              >
                <RefreshCw className={cn("w-3 h-3", syncing && "animate-spin")} />
                <span className="text-xs font-medium lowercase">{syncing ? 'syncing...' : `${pendingCount} pending`}</span>
              </button>
            )}
            
            {/* Streak Badge */}
            <div 
              className="flex items-center gap-1 px-3 py-1 bg-primary/10 rounded-full cursor-pointer hover:bg-primary/20 transition-colors"
              onClick={() => setIsStreakOpen(true)}
              data-testid="streak-badge"
            >
              <Flame className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">{streak}</span>
            </div>
            
            <Link href="/library">
              <Button variant="ghost" size="sm" className="hidden sm:flex lowercase" data-testid="link-library">
                <Library className="w-4 h-4 mr-2" />
                library
              </Button>
            </Link>
            <Link href="/stats">
              <Button variant="ghost" size="sm" className="hidden sm:flex lowercase" data-testid="link-stats">
                <BarChart2 className="w-4 h-4 mr-2" />
                stats
              </Button>
            </Link>
            {competitionEnabled && (
              <Link href="/competition">
                <Button variant="ghost" size="sm" className="hidden sm:flex lowercase" data-testid="link-competition">
                  <Trophy className="w-4 h-4 mr-2" />
                  compete
                </Button>
              </Link>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsSettingsOpen(true)}
              className="hidden sm:flex"
              data-testid="button-settings"
            >
              <Settings className="w-4 h-4" />
            </Button>
            
            <Link href="/library">
              <Button variant="ghost" size="icon" className="sm:hidden" data-testid="link-library-mobile">
                <Library className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/stats">
              <Button variant="ghost" size="icon" className="sm:hidden" data-testid="link-stats-mobile">
                <BarChart2 className="w-4 h-4" />
              </Button>
            </Link>
            {competitionEnabled && (
              <Link href="/competition">
                <Button variant="ghost" size="icon" className="sm:hidden" data-testid="link-competition-mobile">
                  <Trophy className="w-4 h-4" />
                </Button>
              </Link>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsSettingsOpen(true)}
              className="sm:hidden"
              data-testid="button-settings-mobile"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Active Session Area */}
        <section className="mb-12 min-h-[400px] flex flex-col items-center justify-center relative">
          {activeBook ? (
            <div className="w-full max-w-2xl relative z-10">
              <Timer 
                activeBook={activeBook} 
                onSaveSession={handleSaveSession}
                onCancel={() => setActiveBook(null)}
              />
            </div>
          ) : (
            <div className="text-center space-y-6 animate-in fade-in duration-700 w-full">
              <div className="w-full h-48 sm:h-64 rounded-2xl overflow-hidden shadow-sm border border-border/50 mx-auto relative group">
                <img 
                  src={generatedImage} 
                  alt="Reading ambiance" 
                  className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                  <p className="text-white/90 font-serif text-3xl font-medium italic drop-shadow-md lowercase">
                    "time spent reading is time stolen from paradise."
                  </p>
                </div>
              </div>
              
              <div className="space-y-2 mt-12">
                <h2 className="text-3xl font-serif text-foreground lowercase">ready to read?</h2>
                <p className="text-muted-foreground lowercase">select a book from your library to start a session.</p>
              </div>
            </div>
          )}
        </section>

        {/* Current Reads Section */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-serif font-medium flex items-center gap-2 lowercase">
              current reads
              <span className="text-sm font-sans text-muted-foreground font-normal bg-muted px-2 py-0.5 rounded-full">
                {books.filter(b => b.status === 'reading' && b.totalTime > 0).length}
              </span>
            </h2>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="rounded-full shadow-sm hover:shadow-md transition-all lowercase">
                  <Plus className="w-4 h-4 mr-1" /> add book <ChevronDown className="w-3 h-3 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => openAddDialog(false)}>
                  <BookOpen className="w-4 h-4 mr-2" />
                  add book
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openAddDialog(true)}>
                  <Layers className="w-4 h-4 mr-2" />
                  add series book
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-xl lowercase">
                    {editingBookId ? 'edit book' : 'add a new book'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input 
                      id="title" 
                      placeholder="The Great Gatsby" 
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="author">Author</Label>
                    <Input 
                      id="author" 
                      placeholder="F. Scott Fitzgerald" 
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      required
                    />
                  </div>
                  
                  {isSeriesBook && !editingBookId && (
                    <div className="space-y-2">
                      <Label htmlFor="seriesBook">Select Series</Label>
                      <Select value={selectedSeriesBook} onValueChange={setSelectedSeriesBook}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a book series" />
                        </SelectTrigger>
                        <SelectContent>
                          {books
                            .filter(b => b.series)
                            .map(book => (
                              <SelectItem key={book.id} value={book.id}>
                                {book.series} ({book.title})
                              </SelectItem>
                            ))}
                          {books.filter(b => b.series).length === 0 && (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              No series books yet. Create one with a series name first.
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  {!isSeriesBook && (
                    <div className="space-y-2">
                      <Label htmlFor="series">Series (Optional)</Label>
                      <Input 
                        id="series" 
                        placeholder="e.g. Harry Potter" 
                        value={series}
                        onChange={(e) => setSeries(e.target.value)}
                      />
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="genre">genre / tag</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowNewTagForm(!showNewTagForm)}
                        className="h-6 text-xs lowercase"
                        data-testid="button-toggle-new-tag"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        {showNewTagForm ? 'cancel' : 'new tag'}
                      </Button>
                    </div>
                    
                    {showNewTagForm ? (
                      <div className="space-y-3 p-3 border rounded-lg bg-muted/30">
                        <div className="space-y-2">
                          <Label className="text-xs lowercase">tag name</Label>
                          <Input 
                            placeholder="e.g. romance, thriller..."
                            value={newTagName}
                            onChange={(e) => setNewTagName(e.target.value)}
                            className="h-8 text-sm"
                            data-testid="input-new-tag-name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs lowercase">color (hex code)</Label>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-8 h-8 rounded border-2 border-border cursor-pointer"
                              style={{ backgroundColor: newTagColor }}
                              onClick={() => document.getElementById('new-tag-color-picker')?.click()}
                            />
                            <Input 
                              id="new-tag-color-picker"
                              type="color"
                              value={newTagColor}
                              onChange={(e) => setNewTagColor(e.target.value)}
                              className="w-12 h-8 p-0.5 cursor-pointer"
                            />
                            <Input 
                              type="text"
                              value={newTagColor}
                              onChange={(e) => setNewTagColor(e.target.value)}
                              placeholder="#6366f1"
                              className="flex-1 h-8 text-sm font-mono"
                              data-testid="input-new-tag-color"
                            />
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="w-full lowercase"
                          onClick={() => {
                            if (newTagName.trim()) {
                              addGenre(newTagName.trim(), newTagColor);
                              setSelectedGenres(prev => [...prev, newTagName.trim()]);
                              setNewTagName('');
                              setNewTagColor('#6366f1');
                              setShowNewTagForm(false);
                            }
                          }}
                          disabled={!newTagName.trim()}
                          data-testid="button-create-tag"
                        >
                          create & select tag
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {genres.map(genre => {
                            const isSelected = selectedGenres.includes(genre.name);
                            return (
                              <button
                                key={genre.id}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedGenres(prev => prev.filter(g => g !== genre.name));
                                  } else {
                                    setSelectedGenres(prev => [...prev, genre.name]);
                                  }
                                }}
                                className={cn(
                                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all border",
                                  isSelected 
                                    ? "border-transparent text-white" 
                                    : "border-border hover:border-primary/50"
                                )}
                                style={isSelected ? { backgroundColor: genre.color } : {}}
                                data-testid={`toggle-genre-${genre.id}`}
                              >
                                <div 
                                  className={cn("w-2.5 h-2.5 rounded-full", !isSelected && "border")}
                                  style={{ backgroundColor: isSelected ? 'white' : genre.color, borderColor: genre.color }}
                                />
                                {genre.name}
                              </button>
                            );
                          })}
                        </div>
                        {genres.length === 0 && (
                          <p className="text-sm text-muted-foreground lowercase">
                            no tags yet. click "+ new tag" to create one.
                          </p>
                        )}
                        {selectedGenres.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedGenres([])}
                            className="text-xs text-muted-foreground hover:text-foreground lowercase"
                          >
                            clear all
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Language - Only show when multi-language is enabled */}
                  {multiLanguageEnabled && languagesList.length > 0 && (
                    <div className="space-y-2">
                      <Label className="lowercase flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        language
                      </Label>
                      <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                        <SelectTrigger data-testid="select-language">
                          <SelectValue placeholder="select language" />
                        </SelectTrigger>
                        <SelectContent>
                          {languagesList.map(lang => (
                            <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  {/* Book Format */}
                  <div className="space-y-2">
                    <Label className="lowercase flex items-center gap-1">
                      <BookIcon className="w-3 h-3" />
                      format
                    </Label>
                    <Select value={selectedFormat} onValueChange={setSelectedFormat}>
                      <SelectTrigger data-testid="select-format">
                        <SelectValue placeholder="select format (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="physical">
                          <span className="flex items-center gap-2">
                            <BookIcon className="w-4 h-4" />
                            physical book
                          </span>
                        </SelectItem>
                        <SelectItem value="ebook">
                          <span className="flex items-center gap-2">
                            <Tablet className="w-4 h-4" />
                            ebook
                          </span>
                        </SelectItem>
                        <SelectItem value="audiobook">
                          <span className="flex items-center gap-2">
                            <Headphones className="w-4 h-4" />
                            audiobook
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {selectedFormat && (
                      <button
                        type="button"
                        onClick={() => setSelectedFormat('')}
                        className="text-xs text-muted-foreground hover:text-foreground lowercase"
                      >
                        clear format
                      </button>
                    )}
                  </div>
                  
                  {/* Initial Time Spent - Only show for new books */}
                  {!editingBookId && (
                    <div className="space-y-2">
                      <Label className="lowercase">time already spent (optional)</Label>
                      <p className="text-xs text-muted-foreground lowercase">
                        for books you've already started reading elsewhere
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <Input 
                            type="number"
                            min={0}
                            max={999}
                            value={initialHours}
                            onChange={(e) => setInitialHours(Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-20"
                            data-testid="input-initial-hours"
                          />
                          <span className="text-sm text-muted-foreground lowercase">hours</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input 
                            type="number"
                            min={0}
                            max={59}
                            value={initialMinutes}
                            onChange={(e) => setInitialMinutes(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                            className="w-20"
                            data-testid="input-initial-minutes"
                          />
                          <span className="text-sm text-muted-foreground lowercase">minutes</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label>Cover Image</Label>
                    <div className="flex items-center gap-4">
                      <div 
                        className={cn(
                          "w-20 h-28 rounded-md border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/20",
                          coverUrl ? "border-transparent" : "border-muted"
                        )}
                      >
                        {coverUrl ? (
                          <img src={coverUrl} alt="Cover preview" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-muted-foreground/50" />
                        )}
                      </div>
                      
                      <div className="flex-1 space-y-2">
                         <div className="flex gap-2">
                           <Button 
                              type="button" 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Upload className="w-3 h-3 mr-2" />
                              Upload Photo
                           </Button>
                           <input 
                              type="file" 
                              ref={fileInputRef} 
                              className="hidden" 
                              accept="image/*"
                              onChange={handleFileChange}
                           />
                         </div>
                         <div className="text-xs text-muted-foreground">
                            Or paste an image URL below
                         </div>
                         <Input 
                            placeholder="https://example.com/cover.jpg" 
                            value={coverUrl}
                            onChange={(e) => setCoverUrl(e.target.value)}
                            className="h-8 text-xs"
                         />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 gap-2">
                    <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit">{editingBookId ? 'Save Changes' : 'Add to Library'}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            <ImageCropper
              imageSrc={tempImageSrc}
              onCropComplete={handleCropComplete}
              onCancel={handleCropCancel}
              open={showCropper}
            />

            <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-xl lowercase">
                    review book
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleReviewSubmit} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Rating</Label>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                            onClick={() => setRating(i + 1)}
                          >
                            <Star 
                              className={cn(
                                "w-8 h-8 transition-colors", 
                                i < Math.floor(rating) ? "fill-yellow-400 text-yellow-400" : 
                                i < rating ? "fill-yellow-400/50 text-yellow-400" : "fill-transparent text-muted-foreground/30 hover:text-yellow-400"
                              )} 
                            />
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min="0"
                          max="5"
                          step="0.1"
                          value={rating || ''}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val >= 0 && val <= 5) {
                              setRating(Math.round(val * 10) / 10);
                            } else if (e.target.value === '') {
                              setRating(0);
                            }
                          }}
                          className="w-16 h-8 text-center text-sm"
                          data-testid="input-rating"
                        />
                        <span className="text-sm text-muted-foreground">/5</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="review">Notes & Review</Label>
                    <Textarea 
                      id="review" 
                      placeholder="Write your thoughts about this book..." 
                      className="min-h-[150px] resize-none"
                      value={review}
                      onChange={(e) => setReview(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end pt-4 gap-2">
                    <Button type="button" variant="ghost" onClick={() => setIsReviewOpen(false)}>Cancel</Button>
                    <Button type="submit">Save Review</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

          </div>

          {books.filter(b => b.status === 'reading' && b.totalTime > 0).length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {books.filter(b => b.status === 'reading' && b.totalTime > 0).map(book => (
                <BookCard 
                  key={book.id} 
                  book={book}
                  genres={genres}
                  onStartReading={handleStartReading} 
                  onEdit={openEditDialog}
                  onReview={openReviewDialog}
                  onToggleStatus={handleToggleStatus}
                  onDelete={deleteBook}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
              <p className="text-muted-foreground lowercase">no books in progress.</p>
              <p className="text-sm text-muted-foreground/70 lowercase">start reading a book to see it here.</p>
            </div>
          )}
        </section>

        {/* To Be Read Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-serif font-medium flex items-center gap-2 lowercase">
              to be read
              <span className="text-sm font-sans text-muted-foreground font-normal bg-muted px-2 py-0.5 rounded-full">
                {books.filter(b => b.status === 'to-read' || (b.status === 'reading' && b.totalTime === 0)).length}
              </span>
            </h2>
          </div>

          {books.filter(b => b.status === 'to-read' || (b.status === 'reading' && b.totalTime === 0)).length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {books.filter(b => b.status === 'to-read' || (b.status === 'reading' && b.totalTime === 0)).map(book => (
                <BookCard 
                  key={book.id} 
                  book={book}
                  genres={genres}
                  onStartReading={handleStartReading} 
                  onEdit={openEditDialog}
                  onReview={openReviewDialog}
                  onToggleStatus={handleToggleStatus}
                  onDelete={deleteBook}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
              <p className="text-muted-foreground lowercase">your reading queue is empty.</p>
              <Button variant="link" onClick={() => openAddDialog(false)} className="lowercase">add your first book</Button>
            </div>
          )}
        </section>

        {/* Daily Progress Section */}
        <section className="mt-12 pb-8">
          <div className="bg-muted/30 rounded-2xl border-2 border-dashed p-8">
            <div className="flex flex-col items-center text-center">
              <h2 className="text-2xl font-serif font-medium mb-4 lowercase">today's progress</h2>
              <div data-testid="daily-progress">
                <SemicircularProgress 
                  value={todayReadingTime} 
                  max={(settings?.streakGoalMinutes || 5) * 60 * 1000} 
                  size={240}
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="sm:max-w-[450px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl lowercase flex items-center gap-2">
              <Settings className="w-5 h-5" />
              settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 mt-4">
            {/* Account Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                <Label className="text-base font-medium lowercase">account</Label>
              </div>
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {user.profileImageUrl && (
                      <img 
                        src={user.profileImageUrl} 
                        alt="Profile" 
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    )}
                    <div>
                      <p className="font-medium lowercase">{user.firstName || user.email || 'user'}</p>
                      <p className="text-xs text-muted-foreground lowercase">{user.email}</p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => window.location.href = '/api/logout'}
                    className="lowercase"
                    data-testid="button-logout"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    sign out
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-3 lowercase">
                    sign in to sync your reading data across devices
                  </p>
                  <Button 
                    onClick={() => window.location.href = '/api/login'}
                    className="w-full lowercase"
                    data-testid="button-login"
                  >
                    <LogIn className="w-4 h-4 mr-2" />
                    sign in with google
                  </Button>
                </div>
              )}
            </div>
            
            <Separator />
            
            {/* Color Scheme */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" />
                <Label className="text-base font-medium lowercase">color theme</Label>
              </div>
              <p className="text-sm text-muted-foreground lowercase">
                customize your app's primary color
              </p>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-12 h-12 rounded-lg border-2 border-border cursor-pointer"
                />
                <div className="flex-1">
                  <Input 
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#1e3a5f"
                    className="font-mono text-sm"
                  />
                </div>
              </div>
            </div>
            
            <Separator />
            
            {/* Multi-Language Reading */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  <Label className="text-base font-medium lowercase">multi-language reading</Label>
                </div>
                <Switch 
                  checked={multiLanguageEnabled}
                  onCheckedChange={setMultiLanguageEnabled}
                  data-testid="switch-multi-language"
                />
              </div>
              <p className="text-sm text-muted-foreground lowercase">
                enable to track books in different languages and filter by language in your library
              </p>
              
              {multiLanguageEnabled && (
                <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                  <Label className="text-sm lowercase">languages you read in</Label>
                  <div className="flex flex-wrap gap-2">
                    {languagesList.map((lang, index) => (
                      <div 
                        key={index}
                        className="flex items-center gap-1 px-2 py-1 bg-background rounded-full border text-sm"
                      >
                        {lang}
                        <button
                          type="button"
                          onClick={() => setLanguagesList(prev => prev.filter((_, i) => i !== index))}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="add language (e.g., English, Spanish)"
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      className="flex-1"
                      data-testid="input-new-language"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newLanguage.trim()) {
                          e.preventDefault();
                          if (!languagesList.includes(newLanguage.trim())) {
                            setLanguagesList(prev => [...prev, newLanguage.trim()]);
                          }
                          setNewLanguage('');
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (newLanguage.trim() && !languagesList.includes(newLanguage.trim())) {
                          setLanguagesList(prev => [...prev, newLanguage.trim()]);
                          setNewLanguage('');
                        }
                      }}
                      data-testid="button-add-language"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
            
            <Separator />
            
            {/* Competition Feature */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-primary" />
                  <Label className="text-base font-medium lowercase">reading competition</Label>
                </div>
                <Switch 
                  checked={competitionEnabled}
                  onCheckedChange={setCompetitionEnabled}
                  data-testid="switch-competition"
                />
              </div>
              <p className="text-sm text-muted-foreground lowercase">
                enable to compete with friends and view leaderboards. friends can only be added via invite links for privacy.
              </p>
            </div>
            
            <Separator />
            
            {/* Feedback Form */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <Label className="text-base font-medium lowercase">send feedback</Label>
              </div>
              <p className="text-sm text-muted-foreground lowercase">
                have suggestions? let us know what we can improve!
              </p>
              <a 
                href="https://forms.gle/hJk37vzY8p5XeK7t8"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                data-testid="link-feedback"
              >
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm lowercase">open feedback form</span>
              </a>
            </div>
            
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setIsSettingsOpen(false)} className="lowercase">
                cancel
              </Button>
              <Button 
                onClick={() => {
                  updatePrimaryColor(primaryColor);
                  updateMultiLanguage(multiLanguageEnabled, languagesList);
                  updateCompetitionEnabled(competitionEnabled);
                  setIsSettingsOpen(false);
                }}
                className="lowercase"
                data-testid="button-save-settings"
              >
                save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Streak & Reading Overview Dialog */}
      <Dialog open={isStreakOpen} onOpenChange={setIsStreakOpen}>
        <DialogContent className="sm:max-w-[450px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl lowercase flex items-center gap-2">
              <Flame className="w-5 h-5 text-primary" />
              reading overview
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 mt-4">
            {/* Current Streak Display */}
            <div className="text-center p-6 bg-primary/5 rounded-xl">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Flame className="w-8 h-8 text-primary" />
                <span className="text-4xl font-bold text-primary">{streak}</span>
              </div>
              <p className="text-sm text-muted-foreground lowercase">day streak</p>
            </div>

            {/* Monthly Calendar */}
            <div className="space-y-3">
              <Label className="text-base font-medium lowercase">this month</Label>
              <MonthlyReadingCalendar 
                sessions={sessions} 
                primaryColor={settings?.primaryColor || '#1e3a5f'} 
              />
            </div>

            {/* Daily Goal */}
            <div className="space-y-3">
              <Label className="text-base font-medium lowercase">daily reading goal</Label>
              <div className="flex items-center gap-4">
                <Slider 
                  value={[streakGoal]}
                  min={1}
                  max={120}
                  step={1}
                  onValueChange={(val) => setStreakGoal(val[0])}
                  className="flex-1"
                />
                <span className="text-sm font-medium w-16 text-right lowercase">{streakGoal} min</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setIsStreakOpen(false)} className="lowercase">
                cancel
              </Button>
              <Button 
                onClick={() => {
                  updateStreakGoal(streakGoal);
                  setIsStreakOpen(false);
                }}
                className="lowercase"
              >
                save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
