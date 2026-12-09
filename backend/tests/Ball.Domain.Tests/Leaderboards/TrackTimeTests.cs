using Ball.Domain.Leaderboards;

namespace Ball.Domain.Tests.Leaderboards;

public class TrackTimeTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void A_first_finish_is_the_best_time_so_far()
    {
        var best = TrackTime.Record(userId: 1, trackId: 2, timeMs: 61_234, Now);

        Assert.Equal(1, best.UserId);
        Assert.Equal(2, best.TrackId);
        Assert.Equal(61_234, best.TimeMs);
        Assert.Equal(Now, best.AchievedAt);
    }

    [Fact]
    public void A_faster_finish_replaces_the_best_time()
    {
        var best = TrackTime.Record(1, 2, 61_234, Now);

        var improved = best.Improve(59_000, Now.AddHours(1));

        Assert.True(improved);
        Assert.Equal(59_000, best.TimeMs);
        Assert.Equal(Now.AddHours(1), best.AchievedAt);
    }

    [Theory]
    [InlineData(61_234)] // equal is not better: the earlier finish keeps the record
    [InlineData(70_000)]
    public void A_finish_that_is_not_faster_leaves_the_best_time_as_it_was(int timeMs)
    {
        var best = TrackTime.Record(1, 2, 61_234, Now);

        var improved = best.Improve(timeMs, Now.AddHours(1));

        Assert.False(improved);
        Assert.Equal(61_234, best.TimeMs);
        Assert.Equal(Now, best.AchievedAt);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void A_time_must_be_positive(int timeMs)
    {
        Assert.ThrowsAny<ArgumentException>(() => TrackTime.Record(1, 2, timeMs, Now));
        Assert.ThrowsAny<ArgumentException>(() => TrackTime.Record(1, 2, 1000, Now).Improve(timeMs, Now));
    }

    [Theory]
    [InlineData(0, 2)]
    [InlineData(1, 0)]
    public void A_best_time_belongs_to_a_user_and_a_track(int userId, int trackId)
    {
        Assert.ThrowsAny<ArgumentException>(() => TrackTime.Record(userId, trackId, 1000, Now));
    }
}
