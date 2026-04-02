import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Link, useSearch, useLocation } from 'wouter';
import { Trophy, Users, UserPlus, Search, Check, X, ArrowLeft, Clock, BookOpen, Crown, Medal, Link as LinkIcon, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

type User = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  profileImageUrl: string | null;
};

type Friend = {
  friendshipId: string;
  friend: User;
};

type PendingRequest = {
  requestId: string;
  from: User;
};

type LeaderboardEntry = {
  userId: string;
  totalTime: number;
  booksFinished: number;
  user: User;
};

type LeaderboardData = {
  period: string;
  startDate: string;
  leaderboard: LeaderboardEntry[];
};

type InviteData = {
  inviteCode: {
    id: number;
    code: string;
    userId: string;
    usedBy: string | null;
    usedAt: Date | null;
    createdAt: Date;
  };
  inviter: User;
};

export default function Competition() {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [leaderboardPeriod, setLeaderboardPeriod] = useState('week');
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteData, setInviteData] = useState<InviteData | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('invite');
    if (code && isAuthenticated) {
      setInviteCode(code);
      fetchInviteData(code);
    }
  }, [isAuthenticated]);

  const fetchInviteData = async (code: string) => {
    try {
      const res = await fetch(`/api/invite/${code}`);
      if (!res.ok) {
        const data = await res.json();
        setInviteError(data.error || 'Invalid invite code');
        setShowInviteDialog(true);
        return;
      }
      const data = await res.json();
      setInviteData(data);
      setInviteError(null);
      setShowInviteDialog(true);
    } catch (error) {
      setInviteError('Failed to validate invite code');
      setShowInviteDialog(true);
    }
  };

  const { data: friends = [] } = useQuery<Friend[]>({
    queryKey: ['friends'],
    queryFn: async () => {
      const res = await fetch('/api/friends');
      if (!res.ok) throw new Error('Failed to fetch friends');
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: pendingRequests = [] } = useQuery<PendingRequest[]>({
    queryKey: ['friends', 'pending'],
    queryFn: async () => {
      const res = await fetch('/api/friends/pending');
      if (!res.ok) throw new Error('Failed to fetch pending requests');
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: searchResults = [] } = useQuery<User[]>({
    queryKey: ['users', 'search', searchQuery],
    queryFn: async () => {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error('Failed to search users');
      return res.json();
    },
    enabled: isAuthenticated && searchQuery.length >= 2,
  });

  const { data: leaderboard } = useQuery<LeaderboardData>({
    queryKey: ['leaderboard', leaderboardPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard?period=${leaderboardPeriod}`);
      if (!res.ok) throw new Error('Failed to fetch leaderboard');
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const sendRequestMutation = useMutation({
    mutationFn: async (friendId: string) => {
      const res = await fetch('/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendId }),
      });
      if (!res.ok) throw new Error('Failed to send request');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      setSearchQuery('');
    },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const res = await fetch(`/api/friends/accept/${requestId}`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to accept request');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });

  const removeFriendMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(`/api/friends/${friendshipId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to remove friend');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });

  const acceptInviteMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch(`/api/invite/accept/${code}`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to accept invite');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      setShowInviteDialog(false);
      setInviteData(null);
      setInviteCode(null);
      navigate('/competition', { replace: true });
    },
    onError: (error: Error) => {
      setInviteError(error.message);
    },
  });

  const generateInviteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/invite/generate', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to generate invite');
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratedCode(data.code);
      setShowGenerateDialog(true);
    },
  });

  const handleCloseInviteDialog = () => {
    setShowInviteDialog(false);
    setInviteData(null);
    setInviteError(null);
    setInviteCode(null);
    navigate('/competition', { replace: true });
  };

  const copyInviteLink = () => {
    if (generatedCode) {
      const link = `${window.location.origin}/competition?invite=${generatedCode}`;
      navigator.clipboard.writeText(link);
    }
  };

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    if (hours === 0 && minutes === 0) return '0m';
    if (hours === 0) return `${minutes}m`;
    return `${hours}h ${minutes}m`;
  };

  const getUserName = (u: User) => {
    if (u.firstName || u.lastName) {
      return `${u.firstName || ''} ${u.lastName || ''}`.trim();
    }
    return u.email?.split('@')[0] || 'User';
  };

  const getUserInitials = (u: User) => {
    if (u.firstName && u.lastName) {
      return `${u.firstName[0]}${u.lastName[0]}`.toUpperCase();
    }
    if (u.firstName) return u.firstName[0].toUpperCase();
    if (u.email) return u.email[0].toUpperCase();
    return 'U';
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50/50 dark:bg-zinc-950">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-serif font-medium mb-2 lowercase">sign in required</h2>
            <p className="text-muted-foreground mb-4 lowercase">
              please sign in to access the competition features and compare your reading with friends.
            </p>
            <Link href="/">
              <Button className="lowercase">go to home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-stone-50/50 dark:bg-zinc-950">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
                <Trophy className="w-5 h-5" />
              </div>
              <h1 className="font-serif text-xl font-bold tracking-tight lowercase">competition</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Tabs defaultValue="leaderboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto">
            <TabsTrigger value="leaderboard" className="lowercase" data-testid="tab-leaderboard">
              <Trophy className="w-4 h-4 mr-2" />
              leaderboard
            </TabsTrigger>
            <TabsTrigger value="friends" className="lowercase" data-testid="tab-friends">
              <Users className="w-4 h-4 mr-2" />
              friends
              {pendingRequests.length > 0 && (
                <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {pendingRequests.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard" className="space-y-6">
            <div className="flex justify-center gap-2">
              {['day', 'week', 'month', 'year'].map(period => (
                <Button
                  key={period}
                  variant={leaderboardPeriod === period ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setLeaderboardPeriod(period)}
                  className="lowercase"
                  data-testid={`button-period-${period}`}
                >
                  {period}
                </Button>
              ))}
            </div>

            {leaderboard && leaderboard.leaderboard.length > 0 ? (
              <div className="space-y-3">
                {leaderboard.leaderboard.map((entry, index) => (
                  <Card 
                    key={entry.userId} 
                    className={cn(
                      "transition-all",
                      index === 0 && "border-yellow-400 bg-yellow-50/50 dark:bg-yellow-950/20",
                      index === 1 && "border-gray-400 bg-gray-50/50 dark:bg-gray-950/20",
                      index === 2 && "border-amber-600 bg-amber-50/50 dark:bg-amber-950/20",
                      entry.userId === (user as any)?.id && "ring-2 ring-primary"
                    )}
                    data-testid={`leaderboard-entry-${index}`}
                  >
                    <CardContent className="flex items-center gap-4 py-4">
                      <div className="flex items-center justify-center w-10 h-10">
                        {index === 0 ? (
                          <Crown className="w-6 h-6 text-yellow-500" />
                        ) : index === 1 ? (
                          <Medal className="w-6 h-6 text-gray-400" />
                        ) : index === 2 ? (
                          <Medal className="w-6 h-6 text-amber-600" />
                        ) : (
                          <span className="text-lg font-bold text-muted-foreground">{index + 1}</span>
                        )}
                      </div>
                      
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={entry.user.profileImageUrl || undefined} />
                        <AvatarFallback>{getUserInitials(entry.user)}</AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <p className="font-medium">
                          {getUserName(entry.user)}
                          {entry.userId === (user as any)?.id && (
                            <Badge variant="secondary" className="ml-2 lowercase">you</Badge>
                          )}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          <span className="font-medium">{formatTime(entry.totalTime)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <BookOpen className="w-4 h-4" />
                          <span className="font-medium">{entry.booksFinished} books</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Trophy className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium mb-2 lowercase">no competition data yet</h3>
                  <p className="text-muted-foreground lowercase">
                    add friends to start competing and see who reads more!
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="friends" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg lowercase flex items-center gap-2">
                  <LinkIcon className="w-5 h-5" />
                  invite link
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 lowercase">
                  generate a unique invite link to share with friends. they can use it to connect with you directly.
                </p>
                <Button
                  onClick={() => generateInviteMutation.mutate()}
                  disabled={generateInviteMutation.isPending}
                  className="lowercase"
                  data-testid="button-generate-invite"
                >
                  <LinkIcon className="w-4 h-4 mr-2" />
                  generate invite link
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg lowercase flex items-center gap-2">
                  <UserPlus className="w-5 h-5" />
                  add friends
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-users"
                  />
                </div>
                
                {searchResults.length > 0 && (
                  <div className="space-y-2">
                    {searchResults.map(u => {
                      const isFriend = friends.some(f => f.friend.id === u.id);
                      return (
                        <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                          <Avatar>
                            <AvatarImage src={u.profileImageUrl || undefined} />
                            <AvatarFallback>{getUserInitials(u)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium">{getUserName(u)}</p>
                            <p className="text-sm text-muted-foreground">{u.email}</p>
                          </div>
                          {isFriend ? (
                            <Badge variant="secondary" className="lowercase">friends</Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => sendRequestMutation.mutate(u.id)}
                              disabled={sendRequestMutation.isPending}
                              className="lowercase"
                              data-testid={`button-add-friend-${u.id}`}
                            >
                              <UserPlus className="w-4 h-4 mr-1" />
                              add
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {pendingRequests.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg lowercase flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    pending requests
                    <Badge variant="destructive">{pendingRequests.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {pendingRequests.map(req => (
                    <div key={req.requestId} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                      <Avatar>
                        <AvatarImage src={req.from.profileImageUrl || undefined} />
                        <AvatarFallback>{getUserInitials(req.from)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium">{getUserName(req.from)}</p>
                        <p className="text-sm text-muted-foreground lowercase">wants to be friends</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => acceptRequestMutation.mutate(req.requestId)}
                          disabled={acceptRequestMutation.isPending}
                          data-testid={`button-accept-${req.requestId}`}
                        >
                          <Check className="w-4 h-4 text-green-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => removeFriendMutation.mutate(req.requestId)}
                          disabled={removeFriendMutation.isPending}
                          data-testid={`button-reject-${req.requestId}`}
                        >
                          <X className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg lowercase flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  your friends
                  <Badge variant="secondary">{friends.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {friends.length > 0 ? (
                  <div className="space-y-2">
                    {friends.map(f => (
                      <div key={f.friendshipId} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                        <Avatar>
                          <AvatarImage src={f.friend.profileImageUrl || undefined} />
                          <AvatarFallback>{getUserInitials(f.friend)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">{getUserName(f.friend)}</p>
                          <p className="text-sm text-muted-foreground">{f.friend.email}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFriendMutation.mutate(f.friendshipId)}
                          disabled={removeFriendMutation.isPending}
                          className="text-destructive hover:text-destructive lowercase"
                          data-testid={`button-remove-friend-${f.friendshipId}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                    <p className="text-muted-foreground lowercase">
                      no friends yet. search for users above to add friends!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={showInviteDialog} onOpenChange={(open) => !open && handleCloseInviteDialog()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="lowercase">
              {inviteError ? 'invite error' : 'friend invite'}
            </DialogTitle>
            <DialogDescription className="lowercase">
              {inviteError 
                ? inviteError 
                : inviteData 
                  ? `${getUserName(inviteData.inviter)} has invited you to become friends and compete in reading!`
                  : 'Loading invite details...'}
            </DialogDescription>
          </DialogHeader>
          
          {inviteData && !inviteError && (
            <div className="flex items-center gap-4 py-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={inviteData.inviter.profileImageUrl || undefined} />
                <AvatarFallback className="text-xl">{getUserInitials(inviteData.inviter)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-lg">{getUserName(inviteData.inviter)}</p>
                <p className="text-sm text-muted-foreground">{inviteData.inviter.email}</p>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2 sm:justify-end">
            <Button
              variant="outline"
              onClick={handleCloseInviteDialog}
              className="lowercase"
              data-testid="button-decline-invite"
            >
              decline
            </Button>
            {inviteData && !inviteError && inviteCode && (
              <Button
                onClick={() => acceptInviteMutation.mutate(inviteCode)}
                disabled={acceptInviteMutation.isPending}
                className="lowercase"
                data-testid="button-accept-invite"
              >
                <Check className="w-4 h-4 mr-2" />
                accept invite
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="lowercase">invite link generated</DialogTitle>
            <DialogDescription className="lowercase">
              share this link with a friend to connect directly. each link can only be used once.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center gap-2">
            <Input
              value={generatedCode ? `${window.location.origin}/competition?invite=${generatedCode}` : ''}
              readOnly
              className="flex-1 text-sm"
              data-testid="input-invite-link"
            />
            <Button
              size="icon"
              variant="outline"
              onClick={copyInviteLink}
              data-testid="button-copy-invite"
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>

          <DialogFooter>
            <Button
              onClick={() => setShowGenerateDialog(false)}
              className="lowercase"
              data-testid="button-close-generate"
            >
              done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
