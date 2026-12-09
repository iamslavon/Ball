using Ball.Application.Tracks;
using Ball.Domain.Results;

namespace Ball.Application.Results;

/// <summary>A signed-in player finished a race on a published track: keep the time if it is their best there. Times are trusted as sent (no anti-cheat yet).</summary>
public sealed class SubmitTimeHandler(ITrackRepository tracks, IBestTimeStore times, TimeProvider time)
{
    public async Task<SubmitTimeResult> HandleAsync(int userId, int trackId, int timeMs, CancellationToken cancellationToken)
    {
        if (timeMs <= 0) return SubmitTimeResult.Invalid("A race time must be positive.");
        if (!await tracks.IsPublishedAsync(trackId, cancellationToken)) return SubmitTimeResult.TrackNotFound;

        var now = time.GetUtcNow();
        var best = await times.FindAsync(userId, trackId, cancellationToken);
        bool improved;
        if (best is null)
        {
            best = BestTime.Record(userId, trackId, timeMs, now);
            times.Add(best);
            improved = true;
        }
        else
        {
            improved = best.Improve(timeMs, now);
        }
        if (improved) await times.SaveChangesAsync(cancellationToken);

        return SubmitTimeResult.Ok(improved, BestTimeView.From(best));
    }
}
