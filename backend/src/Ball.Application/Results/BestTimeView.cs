using Ball.Domain.Results;

namespace Ball.Application.Results;

/// <summary>A player's best time on a track, in milliseconds, and when it was set.</summary>
public sealed record BestTimeView(int TrackId, int TimeMs, DateTimeOffset AchievedAt)
{
    public static BestTimeView From(BestTime best) => new(best.TrackId, best.TimeMs, best.AchievedAt);
}
