using Ball.Application.Results;
using Ball.Domain.Results;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public sealed class BestTimeRepository(ApplicationDbContext db) : IBestTimeStore
{
    public Task<BestTime?> FindAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        db.BestTimes.FirstOrDefaultAsync(b => b.UserId == userId && b.TrackId == trackId, cancellationToken);

    public void Add(BestTime best) => db.BestTimes.Add(best);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
