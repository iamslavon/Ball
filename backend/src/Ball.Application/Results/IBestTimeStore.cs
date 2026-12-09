using Ball.Domain.Results;

namespace Ball.Application.Results;

/// <summary>Stored best times, one per player and track. Implemented by the persistence layer (Ball.Api/Persistence).</summary>
public interface IBestTimeStore
{
    Task<BestTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken);
    void Add(BestTime best);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
