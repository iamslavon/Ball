using Ball.Application.Tracks.Admin;
using static Ball.Application.Tests.Tracks.Admin.AdminTrackTestData;

namespace Ball.Application.Tests.Tracks.Admin;

public class CreateTrackHandlerTests
{
    private readonly InMemoryTrackRepository _store = new();
    private CreateTrackHandler Handler => new(_store, new FixedTime(Now));

    [Fact]
    public async Task A_new_track_is_stored_as_an_unpublished_draft_created_now()
    {
        var result = await Handler.HandleAsync(new SaveTrackCommand("Oval", Definition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Ok, result.Status);
        var stored = Assert.Single(_store.Saved);
        Assert.Equal(new AdminTrackDetails(stored.Id, "Oval", Definition, false, null, Now, Now), result.Track);
        Assert.Equal(1, _store.SaveCount);
    }

    [Fact]
    public async Task A_name_that_is_already_taken_is_refused_and_nothing_is_stored()
    {
        _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(new SaveTrackCommand("Oval", Definition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.NameTaken, result.Status);
        Assert.Single(_store.Saved);
        Assert.Equal(0, _store.SaveCount);
    }

    [Theory]
    [InlineData("", Definition)]
    [InlineData("Oval", "not json")]
    public async Task An_invalid_track_is_refused_with_a_reason_and_nothing_is_stored(string name, string definition)
    {
        var result = await Handler.HandleAsync(new SaveTrackCommand(name, definition), CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Invalid, result.Status);
        Assert.False(string.IsNullOrWhiteSpace(result.Error));
        Assert.Empty(_store.Saved);
        Assert.Equal(0, _store.SaveCount);
    }
}
