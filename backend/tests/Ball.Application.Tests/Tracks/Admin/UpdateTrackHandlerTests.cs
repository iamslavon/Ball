using Ball.Application.Tracks.Admin;
using static Ball.Application.Tests.Tracks.Admin.AdminTrackTestData;

namespace Ball.Application.Tests.Tracks.Admin;

public class UpdateTrackHandlerTests
{
    private readonly InMemoryTrackRepository _store = new();
    private UpdateTrackHandler Handler => new(_store, new FixedTime(Now));

    [Fact]
    public async Task Name_and_definition_are_replaced_and_the_update_time_is_now()
    {
        var id = _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(id, new SaveTrackCommand("Big Oval", OtherDefinition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Ok, result.Status);
        Assert.Equal(new AdminTrackDetails(id, "Big Oval", OtherDefinition, false, null, Created, Now), result.Track);
        Assert.Equal(1, _store.SaveCount);
    }

    [Fact]
    public async Task A_track_may_keep_its_own_name()
    {
        var id = _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(id, new SaveTrackCommand("Oval", OtherDefinition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Ok, result.Status);
    }

    [Fact]
    public async Task Taking_another_tracks_name_is_refused_and_nothing_changes()
    {
        _store.Seed(Draft("Ring"));
        var id = _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(id, new SaveTrackCommand("Ring", OtherDefinition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.NameTaken, result.Status);
        Assert.Equal("Oval", _store.Saved[1].Name);
        Assert.Equal(Definition, _store.Saved[1].Definition);
        Assert.Equal(0, _store.SaveCount);
    }

    [Fact]
    public async Task An_unknown_track_is_not_found()
    {
        var result = await Handler.HandleAsync(42, new SaveTrackCommand("Oval", Definition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.NotFound, result.Status);
    }

    [Fact]
    public async Task An_invalid_change_is_refused_with_a_reason_and_nothing_changes()
    {
        var id = _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(id, new SaveTrackCommand("Oval", "[]"), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Invalid, result.Status);
        Assert.False(string.IsNullOrWhiteSpace(result.Error));
        Assert.Equal(Definition, _store.Saved[0].Definition);
        Assert.Equal(0, _store.SaveCount);
    }
}
