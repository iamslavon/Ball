namespace Ball.Domain.Results;

/// <summary>
/// A player's best race time on a track (all laps, in milliseconds). Only the best is kept: a slower or equal finish changes nothing.
/// </summary>
public class BestTime
{
    public int Id { get; private set; }
    public int UserId { get; private set; }
    public int TrackId { get; private set; }
    public int TimeMs { get; private set; }
    /// <summary>When the current best was set.</summary>
    public DateTimeOffset AchievedAt { get; private set; }

    private BestTime(int userId, int trackId, int timeMs, DateTimeOffset achievedAt)
    {
        UserId = userId;
        TrackId = trackId;
        TimeMs = timeMs;
        AchievedAt = achievedAt;
    }

    public static BestTime Record(int userId, int trackId, int timeMs, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(userId);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(trackId);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(timeMs);
        return new BestTime(userId, trackId, timeMs, now);
    }

    /// <returns>True if <paramref name="timeMs"/> beat the best time and replaced it.</returns>
    public bool Improve(int timeMs, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(timeMs);
        if (timeMs >= TimeMs) return false;
        TimeMs = timeMs;
        AchievedAt = now;
        return true;
    }
}
