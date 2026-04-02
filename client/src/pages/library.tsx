import { useState, useMemo } from 'react';
import { useBooks, type Book, type Genre } from '@/lib/use-books-api';
import { BookCard } from '@/components/book-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp, Search, Filter, X, Layers, Tag, Globe, EyeOff, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface SeriesStack {
  seriesName: string;
  books: Book[];
}

function SeriesBookStack({ 
  series, 
  genres, 
  onStartReading, 
  onEdit,
  onReview,
  onToggleStatus, 
  onDelete, 
  onReread,
  onToggleHidden
}: { 
  series: SeriesStack;
  genres: Genre[];
  onStartReading: (book: Book) => void;
  onEdit: (book: Book) => void;
  onReview: (book: Book) => void;
  onToggleStatus: (book: Book) => void;
  onDelete: (id: string) => void;
  onReread: (book: Book) => void;
  onToggleHidden: (book: Book) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const sortedBooks = [...series.books].sort((a, b) => (a.seriesOrder || 0) - (b.seriesOrder || 0));
  const visibleBooks = isExpanded ? sortedBooks : sortedBooks.slice(0, 1);
  const hiddenCount = sortedBooks.length - 1;

  return (
    <div className="relative" data-testid={`series-stack-${series.seriesName}`}>
      <div className="relative">
        {!isExpanded && hiddenCount > 0 && (
          <>
            <div 
              className="absolute -top-2 left-1 right-1 h-full rounded-lg bg-muted/60 border border-border/50"
              style={{ zIndex: 1 }}
            />
            {hiddenCount > 1 && (
              <div 
                className="absolute -top-4 left-2 right-2 h-full rounded-lg bg-muted/40 border border-border/30"
                style={{ zIndex: 0 }}
              />
            )}
          </>
        )}
        
        <div className={cn("relative", !isExpanded && "z-10")}>
          {visibleBooks.map((book, index) => (
            <div key={book.id} className={index > 0 ? "mt-4" : ""}>
              <BookCard 
                book={book} 
                genres={genres}
                onStartReading={onStartReading} 
                onEdit={onEdit}
                onReview={onReview}
                onToggleStatus={onToggleStatus}
                onDelete={onDelete}
                onReread={onReread}
                onToggleHidden={onToggleHidden}
              />
            </div>
          ))}
        </div>
      </div>
      
      {hiddenCount > 0 && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 w-full flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
          data-testid={`button-expand-series-${series.seriesName}`}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-3 h-3" />
              collapse series
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              +{hiddenCount} more in series
            </>
          )}
        </button>
      )}
      
      {!isExpanded && (
        <div className="text-center mt-1">
          <span className="text-xs font-medium text-primary lowercase">{series.seriesName}</span>
        </div>
      )}
    </div>
  );
}

export default function Library() {
  const { books, genres, settings, addGenre, updateGenre, deleteGenre, updateBook, deleteBook } = useBooks();
  const [, navigate] = useLocation();
  const [isGenreDialogOpen, setIsGenreDialogOpen] = useState(false);
  const [editingGenre, setEditingGenre] = useState<Genre | null>(null);
  const [genreName, setGenreName] = useState('');
  const [genreColor, setGenreColor] = useState('#6366f1');
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterGenre, setFilterGenre] = useState<string>('all');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');
  const [filterSeries, setFilterSeries] = useState<string>('all');
  const [showHidden, setShowHidden] = useState(false);
  
  const multiLanguageEnabled = settings?.multiLanguageEnabled === 'true';
  const availableLanguages = settings?.languages || [];
  
  // Get unique languages from books
  const bookLanguages = useMemo(() => {
    const langs = new Set<string>();
    books.forEach(book => {
      if (book.language) langs.add(book.language);
    });
    return Array.from(langs);
  }, [books]);

  // Count hidden books
  const hiddenBooksCount = useMemo(() => books.filter(b => b.hidden).length, [books]);

  // Filter books based on search and filters
  const filteredBooks = useMemo(() => {
    return books.filter(book => {
      // Hidden filter
      if (!showHidden && book.hidden) {
        return false;
      }
      if (showHidden && !book.hidden) {
        return false;
      }
      
      // Search query filter (title keywords)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!book.title.toLowerCase().includes(query) && 
            !book.author.toLowerCase().includes(query)) {
          return false;
        }
      }
      
      // Genre filter
      if (filterGenre !== 'all') {
        if (!book.genres?.includes(filterGenre)) {
          return false;
        }
      }
      
      // Language filter (only if multi-language enabled)
      if (multiLanguageEnabled && filterLanguage !== 'all') {
        if (book.language !== filterLanguage) {
          return false;
        }
      }
      
      // Series filter
      if (filterSeries === 'series-only' && !book.series) {
        return false;
      }
      if (filterSeries === 'standalone-only' && book.series) {
        return false;
      }
      
      return true;
    });
  }, [books, searchQuery, filterGenre, filterLanguage, filterSeries, multiLanguageEnabled, showHidden]);

  const { seriesStacks, standaloneBooks } = useMemo(() => {
    const seriesMap = new Map<string, Book[]>();
    const standalone: Book[] = [];
    
    filteredBooks.forEach(book => {
      if (book.series) {
        const existing = seriesMap.get(book.series) || [];
        existing.push(book);
        seriesMap.set(book.series, existing);
      } else {
        standalone.push(book);
      }
    });
    
    const stacks: SeriesStack[] = [];
    seriesMap.forEach((seriesBooks, seriesName) => {
      stacks.push({ seriesName, books: seriesBooks });
    });
    
    return { seriesStacks: stacks, standaloneBooks: standalone };
  }, [filteredBooks]);
  
  const hasActiveFilters = searchQuery || filterGenre !== 'all' || filterLanguage !== 'all' || filterSeries !== 'all';
  
  const clearFilters = () => {
    setSearchQuery('');
    setFilterGenre('all');
    setFilterLanguage('all');
    setFilterSeries('all');
  };

  const handleStartReading = (book: Book) => {
    // Navigate to home and pass the book ID to start reading
    navigate(`/?read=${book.id}`);
  };

  const handleEdit = (book: Book) => {
    // Navigate to home and pass the book ID to edit, with returnTo for navigation back
    navigate(`/?edit=${book.id}&returnTo=/library`);
  };

  const handleReview = (book: Book) => {
    // Navigate to home and pass the book ID to review, with returnTo for navigation back
    navigate(`/?review=${book.id}&returnTo=/library`);
  };

  const handleToggleStatus = (book: Book) => {
    updateBook(book.id, { 
      status: book.status === 'finished' ? 'reading' : 'finished' 
    });
  };

  const handleReread = (book: Book) => {
    updateBook(book.id, { 
      status: 'reading',
      totalTime: 0,
      lastRead: null 
    });
  };

  const handleToggleHidden = (book: Book) => {
    updateBook(book.id, { hidden: !book.hidden });
  };

  const openAddGenreDialog = () => {
    setEditingGenre(null);
    setGenreName('');
    setGenreColor('#6366f1');
    setIsGenreDialogOpen(true);
  };

  const openEditGenreDialog = (genre: Genre) => {
    setEditingGenre(genre);
    setGenreName(genre.name);
    setGenreColor(genre.color);
    setIsGenreDialogOpen(true);
  };

  const handleGenreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (genreName) {
      if (editingGenre) {
        updateGenre(editingGenre.id, { name: genreName, color: genreColor });
      } else {
        addGenre(genreName, genreColor);
      }
      setIsGenreDialogOpen(false);
    }
  };

  const handleDeleteGenre = (genreId: string) => {
    deleteGenre(genreId);
  };

  const presetColors = [
    '#ec4899', '#f43f5e', '#f97316', '#eab308', 
    '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6',
    '#6366f1', '#8b5cf6', '#a855f7', '#64748b'
  ];

  return (
    <div className="min-h-screen bg-background font-body">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="link-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="font-heading text-2xl font-bold text-foreground lowercase">your library</h1>
          </div>
          <div className="flex items-center gap-2">
            {hiddenBooksCount > 0 && (
              <Button 
                variant={showHidden ? "secondary" : "ghost"} 
                size="sm"
                onClick={() => setShowHidden(!showHidden)}
                className="lowercase"
                data-testid="button-toggle-hidden"
              >
                {showHidden ? <Eye className="w-4 h-4 mr-1" /> : <EyeOff className="w-4 h-4 mr-1" />}
                {showHidden ? 'viewing hidden' : `${hiddenBooksCount} hidden`}
              </Button>
            )}
            <Link href="/stats">
              <Button variant="ghost" className="lowercase" data-testid="link-stats">stats</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Search and Filters Section */}
        {multiLanguageEnabled && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="search by title or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
              <Button 
                variant={showFilters ? "secondary" : "outline"} 
                onClick={() => setShowFilters(!showFilters)}
                className="lowercase"
                data-testid="button-toggle-filters"
              >
                <Filter className="w-4 h-4 mr-2" />
                filters
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-2 bg-primary text-primary-foreground">
                    {[filterGenre !== 'all', filterLanguage !== 'all', filterSeries !== 'all'].filter(Boolean).length}
                  </Badge>
                )}
              </Button>
            </div>
            
            {showFilters && (
              <div className="bg-muted/50 rounded-lg p-4 space-y-4 animate-in fade-in slide-in-from-top-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="lowercase flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      genre
                    </Label>
                    <Select value={filterGenre} onValueChange={setFilterGenre}>
                      <SelectTrigger data-testid="select-filter-genre">
                        <SelectValue placeholder="all genres" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">all genres</SelectItem>
                        {genres.map(genre => (
                          <SelectItem key={genre.id} value={genre.name}>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: genre.color }} />
                              {genre.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="lowercase flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      language
                    </Label>
                    <Select value={filterLanguage} onValueChange={setFilterLanguage}>
                      <SelectTrigger data-testid="select-filter-language">
                        <SelectValue placeholder="all languages" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">all languages</SelectItem>
                        {bookLanguages.map(lang => (
                          <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="lowercase flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      book type
                    </Label>
                    <Select value={filterSeries} onValueChange={setFilterSeries}>
                      <SelectTrigger data-testid="select-filter-series">
                        <SelectValue placeholder="all books" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">all books</SelectItem>
                        <SelectItem value="series-only">series only</SelectItem>
                        <SelectItem value="standalone-only">standalone only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {hasActiveFilters && (
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-muted-foreground lowercase">
                      showing {filteredBooks.length} of {books.length} books
                    </span>
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="lowercase" data-testid="button-clear-filters">
                      <X className="w-3 h-3 mr-1" />
                      clear filters
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl font-semibold lowercase">genre tags</h2>
            <Button variant="outline" size="sm" onClick={openAddGenreDialog} data-testid="button-add-genre">
              <Plus className="w-4 h-4 mr-1" />
              add genre
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2 mb-6">
            {genres.length === 0 ? (
              <p className="text-muted-foreground text-sm">no genres yet. add some to organize your books!</p>
            ) : (
              genres.map(genre => (
                <div 
                  key={genre.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-pointer hover:bg-muted/50 transition-colors"
                  style={{ borderColor: genre.color }}
                  onClick={() => openEditGenreDialog(genre)}
                  data-testid={`genre-tag-${genre.id}`}
                >
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: genre.color }}
                  />
                  <span className="text-sm lowercase">{genre.name}</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteGenre(genre.id); }}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    data-testid={`button-delete-genre-${genre.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {seriesStacks.length > 0 && (
          <section>
            <h2 className="font-heading text-xl font-semibold mb-4 lowercase">series ({seriesStacks.length})</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 gap-y-8">
              {seriesStacks.map(series => (
                <SeriesBookStack
                  key={series.seriesName}
                  series={series}
                  genres={genres}
                  onStartReading={handleStartReading}
                  onEdit={handleEdit}
                  onReview={handleReview}
                  onToggleStatus={handleToggleStatus}
                  onDelete={deleteBook}
                  onReread={handleReread}
                  onToggleHidden={handleToggleHidden}
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="font-heading text-xl font-semibold mb-4 lowercase">
            {seriesStacks.length > 0 ? `standalone books (${standaloneBooks.length})` : `all books (${books.length})`}
          </h2>
          
          {(seriesStacks.length > 0 ? standaloneBooks : books).length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {(seriesStacks.length > 0 ? standaloneBooks : books).map(book => (
                <BookCard 
                  key={book.id} 
                  book={book} 
                  genres={genres}
                  onStartReading={handleStartReading} 
                  onEdit={handleEdit}
                  onReview={handleReview}
                  onToggleStatus={handleToggleStatus}
                  onDelete={deleteBook}
                  onReread={handleReread}
                  onToggleHidden={handleToggleHidden}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border-2 border-dashed rounded-xl bg-muted/30">
              <p className="text-muted-foreground">
                {seriesStacks.length > 0 ? 'no standalone books yet.' : 'your library is empty.'}
              </p>
              <Link href="/">
                <Button variant="link">go add some books</Button>
              </Link>
            </div>
          )}
        </section>
      </main>

      <Dialog open={isGenreDialogOpen} onOpenChange={setIsGenreDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading lowercase">
              {editingGenre ? 'edit genre' : 'add genre'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleGenreSubmit} className="space-y-4">
            <div>
              <Label className="lowercase">genre name</Label>
              <Input 
                value={genreName}
                onChange={(e) => setGenreName(e.target.value)}
                placeholder="e.g., romance, sci-fi, mystery"
                data-testid="input-genre-name"
              />
            </div>
            
            <div>
              <Label className="lowercase">color</Label>
              <div className="flex items-center gap-3 mt-2">
                <div 
                  className="w-10 h-10 rounded-full border-2 border-border"
                  style={{ backgroundColor: genreColor }}
                />
                <div className="flex flex-wrap gap-2">
                  {presetColors.map(color => (
                    <button
                      key={color}
                      type="button"
                      className={cn(
                        "w-6 h-6 rounded-full transition-transform hover:scale-110",
                        genreColor === color && "ring-2 ring-offset-2 ring-primary"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setGenreColor(color)}
                      data-testid={`color-${color}`}
                    />
                  ))}
                </div>
              </div>
              <Input 
                type="color"
                value={genreColor}
                onChange={(e) => setGenreColor(e.target.value)}
                className="mt-2 h-10 w-full"
                data-testid="input-genre-color"
              />
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsGenreDialogOpen(false)}>
                cancel
              </Button>
              <Button type="submit" data-testid="button-save-genre">
                {editingGenre ? 'save changes' : 'add genre'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
