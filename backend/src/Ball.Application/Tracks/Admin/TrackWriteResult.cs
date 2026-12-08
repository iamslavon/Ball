namespace Ball.Application.Tracks.Admin;

/// <summary>Outcome of a change to a track: the track as stored, or why nothing was changed.</summary>
public sealed record TrackWriteResult(TrackWriteStatus Status, AdminTrackDetails? Track = null, string? Error = null)
{
    public static TrackWriteResult Ok(AdminTrackDetails track) => new(TrackWriteStatus.Ok, track);
    public static readonly TrackWriteResult NotFound = new(TrackWriteStatus.NotFound);
    public static readonly TrackWriteResult NameTaken = new(TrackWriteStatus.NameTaken, Error: "A track with this name already exists.");
    public static TrackWriteResult Invalid(string error) => new(TrackWriteStatus.Invalid, Error: error);
}
