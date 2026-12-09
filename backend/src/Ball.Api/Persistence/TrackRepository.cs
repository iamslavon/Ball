using Ball.Application.Tracks;
using Ball.Application.Tracks.Admin;
using Ball.Domain.Tracks;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public sealed class TrackRepository(ApplicationDbContext db) : ITrackRepository, ITrackStore
{
    // ITrackRepository: players see published tracks only, in their published version
    public async Task<IReadOnlyList<TrackSummary>> ListSummariesAsync(CancellationToken cancellationToken) =>
        await db.Tracks.AsNoTracking()
            .Where(t => t.PublishedAt != null)
            .Select(t => new TrackSummary(t.Id, t.Name, t.PublishedAt!.Value))
            .ToListAsync(cancellationToken);

    public Task<TrackDetails?> FindDetailsAsync(int id, CancellationToken cancellationToken) =>
        db.Tracks.AsNoTracking()
            .Where(t => t.Id == id && t.PublishedAt != null)
            .Select(t => new TrackDetails(t.Id, t.Name, t.PublishedDefinition!, t.CreatedAt, t.PublishedAt!.Value))
            .FirstOrDefaultAsync(cancellationToken);

    public Task<bool> IsPublishedAsync(int id, CancellationToken cancellationToken) =>
        db.Tracks.AnyAsync(t => t.Id == id && t.PublishedAt != null, cancellationToken);

    // ITrackStore: everything, for the editor
    public async Task<IReadOnlyList<AdminTrackSummary>> ListAllSummariesAsync(CancellationToken cancellationToken) =>
        await db.Tracks.AsNoTracking()
            .Select(t => new AdminTrackSummary(t.Id, t.Name, t.UpdatedAt, t.PublishedAt != null))
            .ToListAsync(cancellationToken);

    public Task<Track?> FindAsync(int id, CancellationToken cancellationToken) =>
        db.Tracks.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);

    public Task<bool> NameTakenAsync(string name, int? exceptId, CancellationToken cancellationToken) =>
        db.Tracks.AnyAsync(t => t.Name == name && t.Id != exceptId, cancellationToken);

    public void Add(Track track) => db.Tracks.Add(track);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
