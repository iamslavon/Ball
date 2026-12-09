namespace Ball.Application.Leaderboards;

/// <param name="Improved">Whether this finish became the new best.</param>
/// <param name="TrackTime">The player's best time on the track after this finish.</param>
public sealed record SubmitTimeResult(SubmitTimeStatus Status, bool Improved = false, TrackTimeView? TrackTime = null, string? Error = null)
{
    public static SubmitTimeResult Ok(bool improved, TrackTimeView trackTime) => new(SubmitTimeStatus.Ok, improved, trackTime);
    public static readonly SubmitTimeResult TrackNotFound = new(SubmitTimeStatus.TrackNotFound);
    public static SubmitTimeResult Invalid(string error) => new(SubmitTimeStatus.Invalid, Error: error);
}
