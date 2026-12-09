namespace Ball.Application.Tracks;

/// <summary>
/// What players can read: published tracks only, in their published version (updated = when it was published).
/// Implemented by the persistence layer (Ball.Api/Persistence).
/// </summary>
public interface ITrackRepository
{
    Task<IReadOnlyList<TrackSummary>> ListSummariesAsync(CancellationToken cancellationToken);
    Task<TrackDetails?> FindDetailsAsync(int id, CancellationToken cancellationToken);
    Task<bool> IsPublishedAsync(int id, CancellationToken cancellationToken);
}
