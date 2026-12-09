using Ball.Application.Results;
using Ball.Domain.Results;

namespace Ball.Application.Tests.Results;

internal sealed class InMemoryBestTimeStore : IBestTimeStore
{
    private readonly List<BestTime> _times = [];

    public IReadOnlyList<BestTime> Saved { get; private set; } = [];
    public int SaveCount { get; private set; }

    public BestTime Seed(BestTime best)
    {
        _times.Add(best);
        Saved = _times.ToList();
        return best;
    }

    public Task<BestTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        Task.FromResult(_times.FirstOrDefault(t => t.UserId == userId && t.TrackId == trackId));

    public void Add(BestTime best) => _times.Add(best);

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        SaveCount++;
        Saved = _times.ToList();
        return Task.CompletedTask;
    }
}
