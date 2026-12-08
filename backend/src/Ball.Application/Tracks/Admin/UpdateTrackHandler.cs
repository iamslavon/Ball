namespace Ball.Application.Tracks.Admin;

/// <summary>Replaces a track's name and working definition. Names are unique; what players get changes only on publish.</summary>
public sealed class UpdateTrackHandler(ITrackStore tracks, TimeProvider time)
{
    public async Task<TrackWriteResult> HandleAsync(int id, SaveTrackCommand command, CancellationToken cancellationToken)
    {
        var track = await tracks.FindAsync(id, cancellationToken);
        if (track is null) return TrackWriteResult.NotFound;
        if (await tracks.NameTakenAsync(command.Name, id, cancellationToken)) return TrackWriteResult.NameTaken;

        try
        {
            track.Update(command.Name, command.Definition, time.GetUtcNow());
        }
        catch (ArgumentException e)
        {
            return TrackWriteResult.Invalid(e.Message);
        }

        await tracks.SaveChangesAsync(cancellationToken);
        return TrackWriteResult.Ok(AdminTrackDetails.From(track));
    }
}
