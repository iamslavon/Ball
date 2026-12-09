using Ball.Application.Tracks;
using Ball.Domain.Leaderboards;

namespace Ball.Application.Leaderboards;

/// <summary>A signed-in player finished a race on a published track: update their track time if the new one beats it. Times are trusted as sent (no anti-cheat yet).</summary>
public sealed class SubmitTimeHandler(ITrackRepository tracks, ILeaderboardStore leaderboard, TimeProvider time)
{
    public async Task<SubmitTimeResult> HandleAsync(int userId, int trackId, int timeMs, CancellationToken cancellationToken)
    {
        if (timeMs <= 0) 
            return SubmitTimeResult.Invalid("A race time must be positive.");
        
        if (!await tracks.IsPublishedAsync(trackId, cancellationToken)) 
            return SubmitTimeResult.TrackNotFound;

        var now = time.GetUtcNow();
        var trackTime = await leaderboard.FindAsync(userId, trackId, cancellationToken);
        bool improved;
        
        if (trackTime is null)
        {
            trackTime = TrackTime.Record(userId, trackId, timeMs, now);
            leaderboard.Add(trackTime);
            improved = true;
        }
        else
        {
            improved = trackTime.Improve(timeMs, now);
        }
        
        if (improved) 
            await leaderboard.SaveChangesAsync(cancellationToken);

        return SubmitTimeResult.Ok(improved, TrackTimeView.From(trackTime));
    }
}
