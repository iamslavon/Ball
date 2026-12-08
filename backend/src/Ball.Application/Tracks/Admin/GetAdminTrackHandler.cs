namespace Ball.Application.Tracks.Admin;

/// <summary>Gets a track for editing (its working definition); null when there is no such track.</summary>
public sealed class GetAdminTrackHandler(ITrackStore tracks)
{
    public async Task<AdminTrackDetails?> HandleAsync(int id, CancellationToken cancellationToken) =>
        await tracks.FindAsync(id, cancellationToken) is { } track ? AdminTrackDetails.From(track) : null;
}
