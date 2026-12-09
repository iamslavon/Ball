using Ball.Application.Leaderboards;
using Ball.Domain.Leaderboards;

namespace Ball.Application.Tests.Leaderboards;

public class ListMyTrackTimesHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly InMemoryLeaderboardStore _times = new();

    [Fact]
    public async Task A_player_gets_their_best_time_on_every_track_they_finished()
    {
        _times.Seed(TrackTime.Record(7, 3, 70_000, Now));
        _times.Seed(TrackTime.Record(7, 2, 61_234, Now));
        _times.Seed(TrackTime.Record(8, 2, 50_000, Now));

        var times = await new ListMyTrackTimesHandler(_times).HandleAsync(7, CancellationToken.None);

        Assert.Equal([new TrackTimeView(2, 61_234, Now), new TrackTimeView(3, 70_000, Now)], times);
    }

    [Fact]
    public async Task A_player_without_finishes_gets_an_empty_list()
    {
        _times.Seed(TrackTime.Record(8, 2, 50_000, Now));

        Assert.Empty(await new ListMyTrackTimesHandler(_times).HandleAsync(7, CancellationToken.None));
    }
}
