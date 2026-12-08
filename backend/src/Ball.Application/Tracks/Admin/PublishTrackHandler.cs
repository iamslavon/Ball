namespace Ball.Application.Tracks.Admin;

/// <summary>Makes a track's current working definition the version players get.</summary>
public sealed class PublishTrackHandler(ITrackStore tracks, TimeProvider time)
{
    public async Task<TrackWriteResult> HandleAsync(int id, CancellationToken cancellationToken)
    {
        var track = await tracks.FindAsync(id, cancellationToken);
        if (track is null) return TrackWriteResult.NotFound;

        track.Publish(time.GetUtcNow());
        await tracks.SaveChangesAsync(cancellationToken);
        return TrackWriteResult.Ok(AdminTrackDetails.From(track));
    }
}
