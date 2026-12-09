using Ball.Application.Leaderboards;
using Ball.Application.Tests.Tracks;
using Ball.Domain.Leaderboards;
using Ball.Domain.Tracks;

namespace Ball.Application.Tests.Leaderboards;

public class SubmitTimeHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private const int UserId = 7;
    private readonly InMemoryTrackRepository _tracks = new();
    private readonly InMemoryLeaderboardStore _times = new();
    private readonly int _trackId;

    public SubmitTimeHandlerTests()
    {
        var track = Track.Create("Oval", "{}", Now);
        track.Publish(Now);
        _trackId = _tracks.Seed(track);
    }

    private SubmitTimeHandler Handler(DateTimeOffset now) => new(_tracks, _times, new FixedTime(now));

    [Fact]
    public async Task The_first_finish_on_a_track_becomes_the_players_best_time()
    {
        var result = await Handler(Now).HandleAsync(UserId, _trackId, 61_234, CancellationToken.None);

        Assert.Equal(SubmitTimeStatus.Ok, result.Status);
        Assert.True(result.Improved);
        Assert.Equal(new TrackTimeView(_trackId, 61_234, Now), result.TrackTime);
        var stored = Assert.Single(_times.Saved);
        Assert.Equal((UserId, _trackId, 61_234), (stored.UserId, stored.TrackId, stored.TimeMs));
    }

    [Fact]
    public async Task A_faster_finish_replaces_the_best_time()
    {
        _times.Seed(TrackTime.Record(UserId, _trackId, 61_234, Now));

        var result = await Handler(Now.AddHours(1)).HandleAsync(UserId, _trackId, 59_000, CancellationToken.None);

        Assert.True(result.Improved);
        Assert.Equal(new TrackTimeView(_trackId, 59_000, Now.AddHours(1)), result.TrackTime);
        Assert.Equal(59_000, Assert.Single(_times.Saved).TimeMs);
        Assert.Equal(1, _times.SaveCount);
    }

    [Fact]
    public async Task A_slower_finish_keeps_the_best_time_and_says_so()
    {
        _times.Seed(TrackTime.Record(UserId, _trackId, 61_234, Now));

        var result = await Handler(Now.AddHours(1)).HandleAsync(UserId, _trackId, 70_000, CancellationToken.None);

        Assert.Equal(SubmitTimeStatus.Ok, result.Status);
        Assert.False(result.Improved);
        Assert.Equal(new TrackTimeView(_trackId, 61_234, Now), result.TrackTime);
        Assert.Equal(0, _times.SaveCount);
    }

    [Fact]
    public async Task Each_player_has_their_own_best_time()
    {
        _times.Seed(TrackTime.Record(99, _trackId, 50_000, Now));

        var result = await Handler(Now).HandleAsync(UserId, _trackId, 61_234, CancellationToken.None);

        Assert.True(result.Improved);
        Assert.Equal(2, _times.Saved.Count);
    }

    [Fact]
    public async Task A_time_on_a_track_players_cannot_see_is_refused()
    {
        var draftId = _tracks.Seed(Track.Create("Draft", "{}", Now));

        var unknown = await Handler(Now).HandleAsync(UserId, 999, 61_234, CancellationToken.None);
        var draft = await Handler(Now).HandleAsync(UserId, draftId, 61_234, CancellationToken.None);

        Assert.Equal(SubmitTimeStatus.TrackNotFound, unknown.Status);
        Assert.Equal(SubmitTimeStatus.TrackNotFound, draft.Status);
        Assert.Empty(_times.Saved);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task A_time_that_is_not_positive_is_refused_with_a_reason(int timeMs)
    {
        var result = await Handler(Now).HandleAsync(UserId, _trackId, timeMs, CancellationToken.None);

        Assert.Equal(SubmitTimeStatus.Invalid, result.Status);
        Assert.False(string.IsNullOrWhiteSpace(result.Error));
        Assert.Empty(_times.Saved);
    }
}
