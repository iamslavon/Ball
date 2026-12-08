using Ball.Application.Tracks.Admin;
using static Ball.Application.Tests.Tracks.Admin.AdminTrackTestData;

namespace Ball.Application.Tests.Tracks.Admin;

public class PublishTrackHandlerTests
{
    private readonly InMemoryTrackRepository _store = new();
    private PublishTrackHandler Handler => new(_store, new FixedTime(Now));

    [Fact]
    public async Task Publishing_makes_the_working_definition_live_now()
    {
        var id = _store.Seed(Draft("Oval"));

        var result = await Handler.HandleAsync(id, CancellationToken.None);

        Assert.Equal(TrackWriteStatus.Ok, result.Status);
        Assert.Equal(new AdminTrackDetails(id, "Oval", Definition, true, Now, Created, Created), result.Track);
        Assert.Equal(Definition, _store.Saved[0].PublishedDefinition);
        Assert.Equal(1, _store.SaveCount);
    }

    [Fact]
    public async Task An_unknown_track_is_not_found()
    {
        var result = await Handler.HandleAsync(42, CancellationToken.None);

        Assert.Equal(TrackWriteStatus.NotFound, result.Status);
        Assert.Equal(0, _store.SaveCount);
    }
}
