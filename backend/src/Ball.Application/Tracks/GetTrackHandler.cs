namespace Ball.Application.Tracks;

/// <summary>Gets one published track by id, in its published version; null when there is no such published track.</summary>
public sealed class GetTrackHandler(ITrackRepository tracks)
{
    public Task<TrackDetails?> HandleAsync(int id, CancellationToken cancellationToken) =>
        tracks.FindDetailsAsync(id, cancellationToken);
}
