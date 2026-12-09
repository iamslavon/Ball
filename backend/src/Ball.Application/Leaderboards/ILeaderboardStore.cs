using Ball.Domain.Leaderboards;

namespace Ball.Application.Leaderboards;

/// <summary>Stored track times (the leaderboards): one per player and track, holding the player's best time there. Implemented by the persistence layer (Ball.Api/Persistence).</summary>
public interface ILeaderboardStore
{
    Task<TrackTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken);
    Task<IReadOnlyList<TrackTime>> ListForUserAsync(int userId, CancellationToken cancellationToken);
    void Add(TrackTime trackTime);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
