using Ball.Application.Leaderboards;
using Ball.Domain.Leaderboards;

namespace Ball.Application.Tests.Leaderboards;

public class GetTrackTimeHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly InMemoryLeaderboardStore _times = new();

    [Fact]
    public async Task A_player_gets_their_best_time_on_a_track()
    {
        _times.Seed(TrackTime.Record(7, 2, 61_234, Now));
        _times.Seed(TrackTime.Record(8, 2, 50_000, Now));

        var best = await new GetTrackTimeHandler(_times).HandleAsync(7, 2, CancellationToken.None);

        Assert.Equal(new TrackTimeView(2, 61_234, Now), best);
    }

    [Fact]
    public async Task Without_a_finish_there_is_no_best_time()
    {
        Assert.Null(await new GetTrackTimeHandler(_times).HandleAsync(7, 2, CancellationToken.None));
    }
}
