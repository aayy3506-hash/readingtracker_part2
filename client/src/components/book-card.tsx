import { useState } from 'react';
import { type Book, type Genre } from '@/lib/use-books-api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Clock, MoreVertical, Edit, Trash2, Star, MessageSquare, CheckCircle, Layers, Tag, RotateCcw, EyeOff, Eye, Book as BookIcon, Tablet, Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BookCardProps {
  book: Book;
  genres?: Genre[];
  onStartReading: (book: Book) => void;
  onEdit: (book: Book) => void;
  onReview: (book: Book) => void;
  onToggleStatus: (book: Book) => void;
  onDelete: (id: string) => void;
  onReread?: (book: Book) => void;
  onToggleHidden?: (book: Book) => void;
}

export function BookCard({ book, genres = [], onStartReading, onEdit, onReview, onToggleStatus, onDelete, onReread, onToggleHidden }: BookCardProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const bookGenres = genres.filter(g => book.genres?.includes(g.name));
  
  const getFormatInfo = (format: string | null | undefined) => {
    switch (format) {
      case 'physical':
        return { icon: BookIcon, label: 'physical', color: '#78716c' };
      case 'ebook':
        return { icon: Tablet, label: 'ebook', color: '#0ea5e9' };
      case 'audiobook':
        return { icon: Headphones, label: 'audiobook', color: '#a855f7' };
      default:
        return null;
    }
  };
  
  const formatInfo = getFormatInfo(book.format);
  
  const formatTotalTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    
    if (hours === 0 && minutes === 0) return 'not started';
    if (hours === 0) return `${minutes}m read`;
    return `${hours}h ${minutes}m read`;
  };

  const isFinished = book.status === 'finished';

  return (
    <Card className={cn(
      "group relative overflow-hidden transition-all hover:shadow-md border-transparent hover:border-primary/10 bg-white dark:bg-zinc-900 flex flex-col h-full",
      isFinished && "opacity-80 hover:opacity-100"
    )}>
      {book.coverUrl ? (
        <div className="relative aspect-[6/7] w-full overflow-hidden bg-muted">
           <div className={cn("absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60 z-10")} />
           <img 
            src={book.coverUrl} 
            alt={book.title} 
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
           <div className="absolute top-2 right-2 z-20 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="h-8 w-8 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 text-white border-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isFinished && onReread && (
                  <DropdownMenuItem onClick={() => onReread(book)}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reread
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onToggleStatus(book)}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {isFinished ? 'Mark as Reading' : 'Mark as Finished'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(book)}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReview(book)}>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Review
                </DropdownMenuItem>
                {onToggleHidden && (
                  <DropdownMenuItem onClick={() => onToggleHidden(book)}>
                    {book.hidden ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
                    {book.hidden ? 'Unhide' : 'Hide'}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setShowDeleteConfirm(true)}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {book.rating && (
            <div className="absolute bottom-2 left-2 z-20 flex items-center gap-1">
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star 
                    key={i} 
                    className={cn(
                      "w-3 h-3 fill-current", 
                      i < Math.floor(book.rating!) ? "text-yellow-400" : 
                      i < book.rating! ? "text-yellow-400/50" : "text-white/30"
                    )} 
                  />
                ))}
              </div>
              <span className="text-[10px] text-white/80 font-medium">{book.rating.toFixed(1)}</span>
            </div>
          )}
          {isFinished && (
            <div className="absolute top-2 left-2 z-20 bg-green-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm shadow-sm">
              Completed
            </div>
          )}
        </div>
      ) : (
        <div 
          className="absolute left-0 top-0 bottom-0 w-1.5 z-10" 
          style={{ backgroundColor: bookGenres[0]?.color || '#d6d3d1' }}
        />
      )}
      
      <div className={cn(
        "flex flex-col flex-1 justify-between", 
        book.coverUrl ? "p-4" : "p-5 pl-7"
      )}>
        <div className="space-y-3">
          {!book.coverUrl && (
             <div className="absolute top-2 right-2 z-20 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
             <DropdownMenu>
               <DropdownMenuTrigger asChild>
                 <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-muted">
                   <MoreVertical className="h-4 w-4" />
                 </Button>
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end">
                 {isFinished && onReread && (
                   <DropdownMenuItem onClick={() => onReread(book)}>
                     <RotateCcw className="w-4 h-4 mr-2" />
                     Reread
                   </DropdownMenuItem>
                 )}
                 <DropdownMenuItem onClick={() => onToggleStatus(book)}>
                   <CheckCircle className="w-4 h-4 mr-2" />
                   {isFinished ? 'Mark as Reading' : 'Mark as Finished'}
                 </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => onEdit(book)}>
                   <Edit className="w-4 h-4 mr-2" />
                   Edit
                 </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => onReview(book)}>
                   <MessageSquare className="w-4 h-4 mr-2" />
                   Review
                 </DropdownMenuItem>
                 {onToggleHidden && (
                   <DropdownMenuItem onClick={() => onToggleHidden(book)}>
                     {book.hidden ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
                     {book.hidden ? 'Unhide' : 'Hide'}
                   </DropdownMenuItem>
                 )}
                 <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setShowDeleteConfirm(true)}>
                   <Trash2 className="w-4 h-4 mr-2" />
                   Delete
                 </DropdownMenuItem>
               </DropdownMenuContent>
             </DropdownMenu>
           </div>
          )}

          <div>
            {(bookGenres.length > 0 || formatInfo) && (
              <div className="flex flex-wrap gap-1 mb-1">
                {formatInfo && (
                  <span 
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-full lowercase flex items-center gap-0.5"
                    style={{ backgroundColor: formatInfo.color + '20', color: formatInfo.color }}
                    data-testid={`badge-format-${book.id}`}
                  >
                    <formatInfo.icon className="w-2.5 h-2.5" />
                    {formatInfo.label}
                  </span>
                )}
                {bookGenres.map(g => (
                  <span 
                    key={g.id}
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-full lowercase flex items-center gap-0.5"
                    style={{ backgroundColor: g.color + '20', color: g.color }}
                  >
                    <Tag className="w-2.5 h-2.5" />
                    {g.name}
                  </span>
                ))}
              </div>
            )}
            {book.series && (
              <div className="text-xs text-primary font-medium mb-1 flex items-center gap-1">
                <Layers className="w-3 h-3" />
                {book.series}
              </div>
            )}
            <h3 className={cn(
              "font-serif font-medium leading-tight group-hover:text-primary transition-colors line-clamp-2",
              book.coverUrl ? "text-base" : "text-lg",
              isFinished && "line-through text-muted-foreground decoration-border"
            )}>
              {book.title}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{book.author}</p>
          </div>
          
          <div className="flex flex-col gap-2">
            {!isFinished && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium uppercase tracking-wider">
                <Clock className="w-3 h-3" />
                {formatTotalTime(book.totalTime)}
              </div>
            )}
            {isFinished && !book.coverUrl && (
               <div className="inline-flex items-center text-[10px] font-bold text-green-600 uppercase tracking-wider bg-green-50 px-2 py-0.5 rounded-full w-fit">
                 <CheckCircle className="w-3 h-3 mr-1" />
                 Completed
               </div>
            )}
            
            {!book.coverUrl && book.rating && (
              <div className="flex items-center gap-1">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star 
                      key={i} 
                      className={cn(
                        "w-3 h-3 fill-current", 
                        i < Math.floor(book.rating!) ? "text-yellow-400" : 
                        i < book.rating! ? "text-yellow-400/50" : "text-stone-300"
                      )} 
                    />
                  ))}
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">{book.rating.toFixed(1)}</span>
              </div>
            )}
          </div>
        </div>

        <div className={cn(
          "flex justify-end gap-2 transition-opacity transform sm:opacity-0 sm:group-hover:opacity-100 sm:translate-y-2 sm:group-hover:translate-y-0",
          book.coverUrl ? "mt-3" : "mt-4"
        )}>
          {isFinished ? (
            <>
              {onReread && (
                <Button 
                  size="sm" 
                  className="rounded-full px-4 h-8 text-xs font-medium flex-1 lowercase"
                  onClick={() => onReread(book)}
                  data-testid={`button-reread-${book.id}`}
                >
                  <RotateCcw className="w-3 h-3 mr-1.5" />
                  reread
                </Button>
              )}
              <Button 
                size="sm" 
                variant="outline"
                className="rounded-full px-4 h-8 text-xs font-medium flex-1 lowercase"
                onClick={() => onReview(book)}
              >
                <MessageSquare className="w-3 h-3 mr-1.5" />
                review
              </Button>
            </>
          ) : (
            <Button 
              size="sm" 
              className="rounded-full px-4 h-8 text-xs font-medium w-full lowercase"
              onClick={() => onStartReading(book)}
            >
              <Play className="w-3 h-3 mr-1.5 fill-current" />
              read
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="lowercase">are you sure?</AlertDialogTitle>
            <AlertDialogDescription className="lowercase">
              this will permanently delete "{book.title}" from your library. this action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="lowercase">cancel</AlertDialogCancel>
            <AlertDialogAction 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 lowercase"
              onClick={() => onDelete(book.id)}
            >
              delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
