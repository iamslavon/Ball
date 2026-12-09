namespace Ball.Application.Leaderboards;

public sealed class ListMyTrackTimesHandler(ILeaderboardStore leaderboard)
{
    public async Task<IReadOnlyList<TrackTimeView>> HandleAsync(int userId, CancellationToken cancellationToken)
    {
        var times = await leaderboard.ListForUserAsync(userId, cancellationToken);

        return times.OrderBy(t => t.TrackId).Select(TrackTimeView.From).ToList();
    }
}
