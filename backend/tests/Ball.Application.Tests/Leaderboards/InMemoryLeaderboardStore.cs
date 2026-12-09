using Ball.Application.Leaderboards;
using Ball.Domain.Leaderboards;

namespace Ball.Application.Tests.Leaderboards;

internal sealed class InMemoryLeaderboardStore : ILeaderboardStore
{
    private readonly List<TrackTime> _times = [];

    public IReadOnlyList<TrackTime> Saved { get; private set; } = [];
    public int SaveCount { get; private set; }

    public TrackTime Seed(TrackTime best)
    {
        _times.Add(best);
        Saved = _times.ToList();
        return best;
    }

    public Task<TrackTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        Task.FromResult(_times.FirstOrDefault(t => t.UserId == userId && t.TrackId == trackId));

    public Task<IReadOnlyList<TrackTime>> ListForUserAsync(int userId, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<TrackTime>>(_times.Where(t => t.UserId == userId).ToList());

    public void Add(TrackTime best) => _times.Add(best);

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        SaveCount++;
        Saved = _times.ToList();
        return Task.CompletedTask;
    }
}
