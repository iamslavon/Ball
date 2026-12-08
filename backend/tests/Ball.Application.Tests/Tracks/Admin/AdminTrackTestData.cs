using Ball.Domain.Tracks;

namespace Ball.Application.Tests.Tracks.Admin;

internal static class AdminTrackTestData
{
    public static readonly DateTimeOffset Created = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);
    public static readonly DateTimeOffset Now = Created.AddDays(1);
    public const string Definition = """{"name":"Oval","gates":[]}""";
    public const string OtherDefinition = """{"name":"Oval","gates":[{"x":1}]}""";

    public static Track Draft(string name) => Track.Create(name, Definition, Created);

    public static Track Published(string name)
    {
        var track = Track.Create(name, Definition, Created);
        track.Publish(Created);
        return track;
    }
}
