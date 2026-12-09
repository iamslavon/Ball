using Ball.Application.Leaderboards;
using Ball.Domain.Leaderboards;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public sealed class LeaderboardRepository(ApplicationDbContext db) : ILeaderboardStore
{
    public Task<TrackTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        db.Leaderboard.FirstOrDefaultAsync(b => b.UserId == userId && b.TrackId == trackId, cancellationToken);

    public async Task<IReadOnlyList<TrackTime>> ListForUserAsync(int userId, CancellationToken cancellationToken) =>
        await db.Leaderboard.Where(b => b.UserId == userId).ToListAsync(cancellationToken);

    public void Add(TrackTime trackTime) => db.Leaderboard.Add(trackTime);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
