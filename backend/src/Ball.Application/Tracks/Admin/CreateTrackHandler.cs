using Ball.Domain.Tracks;

namespace Ball.Application.Tracks.Admin;

/// <summary>Creates a track as an unpublished draft. Names are unique.</summary>
public sealed class CreateTrackHandler(ITrackStore tracks, TimeProvider time)
{
    public async Task<TrackWriteResult> HandleAsync(SaveTrackCommand command, CancellationToken cancellationToken)
    {
        Track track;
        try
        {
            track = Track.Create(command.Name, command.Definition, time.GetUtcNow());
        }
        catch (ArgumentException e)
        {
            return TrackWriteResult.Invalid(e.Message);
        }

        if (await tracks.NameTakenAsync(track.Name, null, cancellationToken)) return TrackWriteResult.NameTaken;

        tracks.Add(track);
        await tracks.SaveChangesAsync(cancellationToken);
        return TrackWriteResult.Ok(AdminTrackDetails.From(track));
    }
}
