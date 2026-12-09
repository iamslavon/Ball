namespace Ball.Application.Results;

/// <param name="Improved">Whether this finish became the new best.</param>
/// <param name="Best">The best time after this finish.</param>
public sealed record SubmitTimeResult(SubmitTimeStatus Status, bool Improved = false, BestTimeView? Best = null, string? Error = null)
{
    public static SubmitTimeResult Ok(bool improved, BestTimeView best) => new(SubmitTimeStatus.Ok, improved, best);
    public static readonly SubmitTimeResult TrackNotFound = new(SubmitTimeStatus.TrackNotFound);
    public static SubmitTimeResult Invalid(string error) => new(SubmitTimeStatus.Invalid, Error: error);
}
