using Ball.Domain.Leaderboards;

namespace Ball.Application.Leaderboards;

/// <summary>A player's best time on a track, in milliseconds, and when it was set.</summary>
public sealed record TrackTimeView(int TrackId, int TimeMs, DateTimeOffset AchievedAt)
{
    public static TrackTimeView From(TrackTime trackTime) => new(trackTime.TrackId, trackTime.TimeMs, trackTime.AchievedAt);
}
