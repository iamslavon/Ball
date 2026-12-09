namespace Ball.Application.Leaderboards;

public sealed class GetTrackTimeHandler(ILeaderboardStore leaderboard)
{
    public async Task<TrackTimeView?> HandleAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        await leaderboard.FindAsync(userId, trackId, cancellationToken) is { } trackTime ? TrackTimeView.From(trackTime) : null;
}
