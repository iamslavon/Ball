namespace Ball.Domain.Leaderboards;

/// <summary>
/// A player's best race time on a track (all laps, in milliseconds). One per player and track; together they make up the track's leaderboard.
/// Only a faster finish updates it; a slower or equal one changes nothing.
/// </summary>
public class TrackTime
{
    public int Id { get; private set; }
    public int UserId { get; private set; }
    public int TrackId { get; private set; }
    public int TimeMs { get; private set; }
    /// <summary>When the current best was set.</summary>
    public DateTimeOffset AchievedAt { get; private set; }

    private TrackTime(int userId, int trackId, int timeMs, DateTimeOffset achievedAt)
    {
        UserId = userId;
        TrackId = trackId;
        TimeMs = timeMs;
        AchievedAt = achievedAt;
    }

    public static TrackTime Record(int userId, int trackId, int timeMs, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(userId);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(trackId);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(timeMs);
        return new TrackTime(userId, trackId, timeMs, now);
    }

    /// <returns>True if <paramref name="timeMs"/> beat the best time and replaced it.</returns>
    public bool Improve(int timeMs, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(timeMs);

        if (timeMs >= TimeMs) 
            return false;
        
        TimeMs = timeMs;
        AchievedAt = now;
        
        return true;
    }
}
