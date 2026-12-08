using Ball.Domain.Tracks;

namespace Ball.Application.Tracks.Admin;

/// <summary>Stored tracks for editing: drafts included. Implemented by the persistence layer (Ball.Api/Persistence).</summary>
public interface ITrackStore
{
    Task<IReadOnlyList<AdminTrackSummary>> ListAllSummariesAsync(CancellationToken cancellationToken);
    Task<Track?> FindAsync(int id, CancellationToken cancellationToken);
    /// <summary>True if a track other than <paramref name="exceptId"/> already has this name.</summary>
    Task<bool> NameTakenAsync(string name, int? exceptId, CancellationToken cancellationToken);
    void Add(Track track);
    /// <summary>Stores added and changed tracks; new tracks get their ids.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
